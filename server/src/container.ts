// Raiz de composição: o único lugar que conhece as implementações concretas
// e liga cada serviço às suas dependências.
import type pg from "pg";
import { loadConfig, type Config } from "./config.js";
import { createPool } from "./infra/db/pool.js";
import { PgUnitOfWork } from "./infra/db/PgUnitOfWork.js";
import { BcryptHasher } from "./infra/security/BcryptHasher.js";
import { JwtSessionTokens } from "./infra/security/JwtSessionTokens.js";
import { AuthService } from "./application/services/AuthService.js";
import { CategoryService } from "./application/services/CategoryService.js";
import { ActivityService } from "./application/services/ActivityService.js";
import { AgendaService } from "./application/services/AgendaService.js";
import { SessionCookie } from "./http/session.js";

export interface Container {
  config: Config;
  pool: pg.Pool;
  cookie: SessionCookie;
  services: {
    auth: AuthService;
    categories: CategoryService;
    activities: ActivityService;
    agenda: AgendaService;
  };
}

export function createContainer(config: Config = loadConfig()): Container {
  const pool = createPool(config.DATABASE_URL, config.DB_POOL_MAX);
  const uow = new PgUnitOfWork(pool);
  const hasher = new BcryptHasher(config.BCRYPT_COST);
  return {
    config,
    pool,
    cookie: new SessionCookie(new JwtSessionTokens(config.JWT_SECRET), config.NODE_ENV === "production"),
    services: {
      auth: new AuthService(uow, hasher),
      categories: new CategoryService(uow),
      activities: new ActivityService(uow),
      agenda: new AgendaService(uow),
    },
  };
}
