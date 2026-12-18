import pg from "pg";

// Datas (DATE) e horários (TIME) voltam como texto, sem conversão de fuso.
pg.types.setTypeParser(1082, (v) => v);
pg.types.setTypeParser(1083, (v) => v.slice(0, 5));

const needsSsl = /neon\.tech|sslmode=require/.test(process.env.DATABASE_URL ?? "");

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: needsSsl ? { rejectUnauthorized: true } : undefined,
  max: 5,
});

export async function query<T extends pg.QueryResultRow = any>(text: string, params: unknown[] = []) {
  const res = await pool.query<T>(text, params);
  return res.rows;
}
