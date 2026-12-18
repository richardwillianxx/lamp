import type { CategoryRepository } from "../../application/ports.js";
import type { Category, CategoryDraft } from "../../domain/category.js";
import type { Executor } from "../db/pool.js";

const COLS = "id, name, color, icon, position";

export class PgCategoryRepository implements CategoryRepository {
  constructor(private readonly db: Executor) {}

  async list(userId: number) {
    return (await this.db.query<Category>(`SELECT ${COLS} FROM categories WHERE user_id = $1 ORDER BY position, id`, [userId])).rows;
  }
  async exists(userId: number, id: number) {
    return (await this.db.query("SELECT 1 FROM categories WHERE id = $1 AND user_id = $2", [id, userId])).rows.length > 0;
  }
  async create(userId: number, c: CategoryDraft) {
    const { rows } = await this.db.query<Category>(
      `INSERT INTO categories (user_id, name, color, icon, position)
       VALUES ($1, $2, $3, $4, COALESCE((SELECT MAX(position) + 1 FROM categories WHERE user_id = $1), 0))
       RETURNING ${COLS}`, [userId, c.name, c.color, c.icon]);
    return rows[0];
  }
  async createMany(userId: number, list: CategoryDraft[]) {
    await this.db.query(
      `INSERT INTO categories (user_id, name, color, icon, position)
       SELECT $1, n, c, i, p - 1 FROM unnest($2::text[], $3::text[], $4::text[]) WITH ORDINALITY AS t(n, c, i, p)`,
      [userId, list.map((c) => c.name), list.map((c) => c.color), list.map((c) => c.icon)]);
  }
  async update(userId: number, id: number, p: Partial<CategoryDraft>) {
    const { rows } = await this.db.query<Category>(
      `UPDATE categories SET name = COALESCE($3, name), color = COALESCE($4, color), icon = COALESCE($5, icon)
       WHERE id = $1 AND user_id = $2 RETURNING ${COLS}`, [id, userId, p.name ?? null, p.color ?? null, p.icon ?? null]);
    return rows[0] ?? null;
  }
  async remove(userId: number, id: number) {
    return (await this.db.query("DELETE FROM categories WHERE id = $1 AND user_id = $2", [id, userId])).rowCount! > 0;
  }
}
