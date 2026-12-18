import type { UserRepository } from "../../application/ports.js";
import type { Theme, User } from "../../domain/user.js";
import type { Executor } from "../db/pool.js";

const PUBLIC = `id, name, email, theme, created_at AS "createdAt"`;
const CRED = `id, password_hash AS "passwordHash", session_version AS "sessionVersion",
  failed_attempts AS "failedAttempts", locked_until AS "lockedUntil"`;

export class PgUserRepository implements UserRepository {
  constructor(private readonly db: Executor) {}

  async findById(id: number) {
    return (await this.db.query<User>(`SELECT ${PUBLIC} FROM users WHERE id = $1`, [id])).rows[0] ?? null;
  }
  async findCredentialsByEmail(email: string) {
    const { rows } = await this.db.query(
      `SELECT ${CRED}, email FROM users WHERE email = $1`, [email]);
    return rows[0] ?? null;
  }
  async findCredentialsById(id: number) {
    const { rows } = await this.db.query(
      `SELECT ${CRED} FROM users WHERE id = $1`, [id]);
    return rows[0] ?? null;
  }
  async emailExists(email: string) {
    return (await this.db.query("SELECT 1 FROM users WHERE email = $1", [email])).rows.length > 0;
  }
  async create(d: { name: string; email: string; passwordHash: string }) {
    const { rows } = await this.db.query<User>(
      `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING ${PUBLIC}`, [d.name, d.email, d.passwordHash]);
    return rows[0];
  }
  async updateProfile(id: number, p: { name?: string; theme?: Theme }) {
    return (await this.db.query<User>(
      `UPDATE users SET name = COALESCE($2, name), theme = COALESCE($3, theme) WHERE id = $1 RETURNING ${PUBLIC}`,
      [id, p.name ?? null, p.theme ?? null])).rows[0];
  }
  async updatePassword(id: number, passwordHash: string) {
    await this.db.query("UPDATE users SET password_hash = $2 WHERE id = $1", [id, passwordHash]);
  }
  async registerFailedLogin(id: number, maxAttempts: number, lockUntil: Date) {
    await this.db.query(
      `UPDATE users SET
         locked_until    = CASE WHEN failed_attempts + 1 >= $2 THEN $3 ELSE locked_until END,
         failed_attempts = CASE WHEN failed_attempts + 1 >= $2 THEN 0 ELSE failed_attempts + 1 END
       WHERE id = $1`, [id, maxAttempts, lockUntil]);
  }
  async resetFailedLogins(id: number) {
    await this.db.query("UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE id = $1", [id]);
  }
  async bumpSessionVersion(id: number) {
    const { rows } = await this.db.query("UPDATE users SET session_version = session_version + 1 WHERE id = $1 RETURNING session_version AS v", [id]);
    return rows[0].v as number;
  }
}
