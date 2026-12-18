import "dotenv/config";
import { loadConfig } from "./config.js";
import { createPool } from "./infra/db/pool.js";
import { migrate } from "./infra/db/migrate.js";

const config = loadConfig();
const pool = createPool(config.DATABASE_URL, 1);
migrate(pool).then(() => pool.end()).catch((e) => { console.error(e); process.exit(1); });
