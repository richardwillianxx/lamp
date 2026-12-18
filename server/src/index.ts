import "dotenv/config";
import { createContainer } from "./container.js";
import { createApp } from "./http/app.js";
import { migrate } from "./infra/db/migrate.js";

const container = createContainer();
await migrate(container.pool);
const server = createApp(container).listen(container.config.PORT, () =>
  console.log(`API do Lâmpada em http://localhost:${container.config.PORT}`));

// Desligamento limpo: termina as requisições em andamento e fecha o banco.
for (const sig of ["SIGINT", "SIGTERM"] as const) {
  process.on(sig, () => server.close(() => container.pool.end().then(() => process.exit(0))));
}
