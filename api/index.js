// Entrada da API na Vercel (função serverless). Usa o servidor já compilado em server/dist.
// As migrações não rodam aqui: rode "npm run db:migrate -w server" apontando para o banco de produção.
import { createContainer } from "../server/dist/container.js";
import { createApp } from "../server/dist/http/app.js";

export default createApp(createContainer());
