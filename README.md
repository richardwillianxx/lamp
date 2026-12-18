# 🏮 Lâmpada

> "Lâmpada para os meus pés é tua palavra e luz, para o meu caminho." — Salmos 119:105

Agenda pessoal de rotina e eventos: dia, semana e mês. Funciona no celular e no computador.

## O que já funciona

- Login com e-mail e senha (sessão de 30 dias).
- **Dia**: linha do tempo com destaque de "agora".
  - Deslize → para marcar **feito**, ← para **atrasado**.
  - Toque numa atividade para editar.
- **Semana**: lista no celular, 7 colunas no computador. Dá para copiar um dia para outros.
- **Mês**: calendário com bolinhas por categoria e ★ nos eventos especiais.
- Rotinas (repetem por dia da semana) e eventos especiais (data única, com ★).
- Barra de atrasados, que funciona como lembrete.
- Categorias editáveis (nome, emoji, cor).
- Tema claro, escuro ou automático.

## Ainda falta

- Arrastar para reordenar ou mover para outro dia.
- Deploy (Vercel + Neon).
- MCP e integração com o Google Agenda.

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
