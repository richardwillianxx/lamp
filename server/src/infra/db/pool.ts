import pg from "pg";

// Datas (DATE) e horários (TIME) voltam como texto, sem conversão de fuso.
pg.types.setTypeParser(1082, (v) => v);
pg.types.setTypeParser(1083, (v) => v.slice(0, 5));

export type Executor = Pick<pg.Pool, "query"> | Pick<pg.PoolClient, "query">;

export function createPool(url: string, max: number) {
  const needsSsl = /neon\.tech|sslmode=require/.test(url);
  return new pg.Pool({
    connectionString: url,
    ssl: needsSsl ? { rejectUnauthorized: true } : undefined,
    max,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
  });
}
