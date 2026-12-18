# 🏮 Lâmpada

> "Lâmpada para os meus pés é tua palavra e luz, para o meu caminho." — Salmos 119:105

Agenda pessoal de rotina e eventos: dia, semana e mês. Funciona no celular e no computador.

## O que já funciona

- Login com e-mail e PIN de 6 números (sessão de 30 dias; bloqueio de 15 min após 5 erros).
- **Dia**: linha do tempo com destaque de "agora".
  - Deslize → para marcar **feito**, ← para **atrasado**.
  - Toque numa atividade para editar.
- **Semana**: lista no celular, 7 colunas no computador. Dá para copiar um dia para outros.
- **Mês**: calendário com bolinhas por categoria e ★ nos eventos especiais.
- Rotinas (repetem por dia da semana) e eventos especiais (data única, com ★).
- Barra de atrasados, que funciona como lembrete.
- Categorias editáveis (nome, emoji, cor).
- Tema claro, escuro ou automático.

- **Arrastar**: segure e arraste para mudar a ordem do dia ou soltar em outro dia (Dia, Semana no computador e eventos no Mês).
- Perfil com estatísticas, troca de PIN, edição do nome e sair de todos os aparelhos.
- Categorias personalizadas (nome, ícone e cor).
- Interface com Mantine, animações (motion) e ícones Tabler; sem alertas do navegador.

Arquitetura, segurança e escalabilidade: [docs/ARQUITETURA.md](docs/ARQUITETURA.md).

## Próximos passos

- Colocar no ar (Vercel + Neon), como no passo a passo abaixo.
- MCP e integração com o Google Agenda.
- Notificações.

## Stack

- React 19 + Vite (pasta `client`).
- Node + Express 5 + TypeScript (pasta `server`).
- Postgres.

## Rodar no computador

Precisa de Node 22+ e Postgres.

1. Crie o banco:
   ```bash
   createdb lampada
   ```
2. Crie a configuração do servidor e ajuste o `DATABASE_URL` e o `JWT_SECRET`:
   ```bash
   cp server/.env.example server/.env
   ```
3. Instale as dependências:
   ```bash
   npm install
   ```
4. Suba a API (porta 3001) e o site (porta 5173):
   ```bash
   npm run dev
   ```

Abra http://localhost:5173. As migrações rodam sozinhas quando a API inicia.

Os testes da API usam um banco `lampada_test`:

```bash
npm test
```

## Colocar no ar (Vercel + Neon, grátis)

1. **Banco:** crie um projeto em neon.tech e copie a connection string **pooled** (com `-pooler` e `?sslmode=require`).
2. **Tabelas:** rode as migrações uma vez, apontando para o Neon:
   ```bash
   DATABASE_URL="postgres://...neon.tech/...?sslmode=require" JWT_SECRET="$(openssl rand -base64 48)" npm run db:migrate -w server
   ```
3. **Vercel:** importe o repositório em vercel.com, sem mudar nada no build (o `vercel.json` já configura).
4. **Variáveis de ambiente** (Settings → Environment Variables):
   - `DATABASE_URL`: a URL pooled do Neon.
   - `JWT_SECRET`: gere com `openssl rand -base64 48` (32+ caracteres).
   - `NODE_ENV`: `production`.
5. Faça o deploy. Cada push na `main` publica de novo.
