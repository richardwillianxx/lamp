import "dotenv/config";
import { app } from "./app.js";
import { migrate } from "./migrate.js";

const port = Number(process.env.PORT ?? 3001);
await migrate();
app.listen(port, () => console.log(`API do Lâmpada em http://localhost:${port}`));
