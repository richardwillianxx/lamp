import type pg from "pg";
import type { Repositories, UnitOfWork } from "../../application/ports.js";
import type { Executor } from "./pool.js";
import { PgUserRepository } from "../repositories/PgUserRepository.js";
import { PgCategoryRepository } from "../repositories/PgCategoryRepository.js";
import { PgActivityRepository } from "../repositories/PgActivityRepository.js";
import { PgActivityLogRepository } from "../repositories/PgActivityLogRepository.js";

function makeRepos(db: Executor): Repositories {
  return {
    users: new PgUserRepository(db),
    categories: new PgCategoryRepository(db),
    activities: new PgActivityRepository(db),
    logs: new PgActivityLogRepository(db),
  };
}

export class PgUnitOfWork implements UnitOfWork {
  readonly repos: Repositories;

  constructor(private readonly pool: pg.Pool) {
    this.repos = makeRepos(pool);
  }

  async transaction<T>(work: (repos: Repositories) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const result = await work(makeRepos(client));
      await client.query("COMMIT");
      return result;
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    } finally {
      client.release();
    }
  }
}
