# Arquitetura do Lâmpada

## Visão geral

```
Navegador (React)  ──HTTPS──▶  API (Express)  ──SQL──▶  Postgres
client/                         server/                  Neon (produção)
```

Na Vercel, o site (`client/dist`) é servido como arquivos estáticos e a API roda como função serverless (`api/index.js`). Os dois ficam no mesmo domínio, então não há CORS e o cookie de sessão é do próprio site.

## Servidor — camadas

```
server/src/
├─ domain/          regras puras: sem Express, sem banco
│  ├─ activity.ts   o que é uma atividade, normalizar, acontece no dia?, mover, reordenar
│  ├─ time.ts       datas e horários
│  ├─ user.ts, category.ts
│  └─ errors.ts     DomainError (validation, not_found, conflict, unauthorized, limit)
├─ application/     casos de uso
│  ├─ ports.ts      interfaces: repositórios, unidade de trabalho, hasher
│  └─ services/     AuthService, CategoryService, ActivityService, AgendaService
├─ infra/           implementações concretas das interfaces
│  ├─ db/           pool, migrações, PgUnitOfWork (transações)
│  ├─ repositories/ PgUserRepository, PgCategoryRepository, ...
│  └─ security/     BcryptHasher, JwtSessionTokens
├─ http/            entrada HTTP
│  ├─ schemas/      validação dos dados que chegam (zod)
│  ├─ routes/       rotas finas: validam, chamam o serviço, respondem
│  ├─ middleware/   auth, erros, segurança
│  └─ app.ts        createApp(container)
├─ container.ts     raiz de composição: liga as implementações aos serviços
├─ config.ts        variáveis de ambiente validadas
└─ index.ts         sobe o servidor (local); api/index.js faz o mesmo na Vercel
```

**Regra de dependência:** `http → application → domain`, e `infra → application (ports)`.
O domínio não importa nada de fora. Os serviços conhecem só interfaces, nunca o Postgres.

### SOLID na prática

| Princípio | Onde |
|---|---|
| **S** – responsabilidade única | rota só traduz HTTP; serviço só orquestra; regra fica no domínio; SQL só no repositório |
| **O** – aberto/fechado | nova tela de arrastar = marcar o HTML com `data-drop-day`; novo canal (MCP, Google Agenda) = nova entrada chamando os mesmos serviços |
| **L** – substituição | repositórios em memória (`test/unit/memory.ts`) substituem os do Postgres e os serviços funcionam igual |
| **I** – interfaces enxutas | uma interface por repositório; `PasswordHasher` só com `hash` e `verify` |
| **D** – inversão de dependência | serviços recebem `UnitOfWork` e `PasswordHasher` pelo construtor; só o `container.ts` conhece as classes concretas |

## Regras de arrastar

- **Reordenar um dia:** os horários do dia ficam fixos e as atividades trocam de lugar entre eles, cada uma mantendo a duração.
- **Mover para outro dia:** mantém o horário. Rotina troca o dia da semana; evento troca a data.
- **Rotina que repete em vários dias:** se o horário muda só num dia, aquele dia vira uma rotina separada (`detachWeekday`), e o status "feito/atrasado" do dia vai junto. Os outros dias não mudam.
- O front mostra a mudança na hora (otimista) e confirma com a API; se der erro, recarrega do servidor.

## Front — por funcionalidade

```
client/src/
├─ app/          App (login ou tela principal) e HomeScreen (monta as peças)
├─ entities/     tipos compartilhados
├─ features/
│  ├─ auth/        authApi, useSession, AuthScreen
│  ├─ agenda/      useAgenda, useCalendarNav, DayView, WeekView, MonthView, DayStrip, LateSheet
│  ├─ activities/  activitiesApi, ActivitySheet, CopyDaySheet
│  ├─ categories/  categoriesApi, useCategories, CategoryEditor
│  ├─ categories/  CategoriesPage, CategoryEditor
│  └─ profile/     ProfilePage, PinModal
└─ shared/
   ├─ api/http.ts  único cliente HTTP
   ├─ dnd/         arrastar e soltar genérico
   ├─ lib/         datas
   └─ ui/          Sheet, Toast, Lantern, estilos
```

Telas só desenham; a lógica fica em hooks. Cada funcionalidade tem sua API, seus hooks e suas telas.

## Segurança

- PIN de 6 dígitos com bcrypt (custo 12); 5 erros bloqueiam a conta por 15 min. Login compara mesmo quando o e-mail não existe, para não revelar quais contas existem.
- Sessão em cookie **httpOnly**, **SameSite=Lax** e **Secure** em produção, com JWT HS256 de 30 dias.
- **Versão da sessão**: "sair de todos os aparelhos" e "trocar PIN" invalidam os outros logins na hora.
- **CSRF**: toda escrita exige JSON ou o cabeçalho `X-Requested-With: lampada`.
- **Força bruta**: 10 tentativas de login/cadastro a cada 15 min por IP; 300 requisições por minuto no geral.
- **Isolamento**: toda consulta filtra por `user_id`; um teste confere que um usuário não vê nem mexe no do outro.
- Validação de tudo que chega (zod) e limites de tamanho (corpo 100 kb, 1000 atividades por usuário, período de 62 dias).
- Cabeçalhos: helmet na API; CSP, HSTS e outros no site (`vercel.json`).
- Erros inesperados não vazam detalhes. A configuração é validada na subida, e o servidor não sobe sem segredo forte em produção.

## Escalabilidade

- **API sem estado:** a sessão vai no cookie, então qualquer instância atende qualquer pedido. A Vercel escala sozinha.
- **Banco:** índices para agenda e atrasados; o pool é configurável (`DB_POOL_MAX`). Use a URL **pooled** do Neon em produção.
- **Consultas limitadas:** a agenda busca no máximo 62 dias; a lista de atrasados tem limite.
- **Limite de tentativas:** fica em memória, por instância. Se precisar de um limite global, troque por um store Redis (Upstash) em `middleware/security.ts`, sem mudar o resto.
- **Para crescer:** MCP, Google Agenda e notificações entram como novas portas e adaptadores, chamando os mesmos serviços.

## Testes

- `test/unit/domain.test.ts`: regras puras (datas, mover, reordenar).
- `test/unit/services.test.ts`: serviços com repositórios em memória, sem banco.
- `test/api.test.ts`: API de ponta a ponta com Postgres (conta, agenda, arrastar, segurança, isolamento).
- CI no GitHub Actions: tipos, testes, build e auditoria de dependências a cada push.
