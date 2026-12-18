import type { ActivityRepository } from "../../application/ports.js";
import type { Activity, ActivityDraft } from "../../domain/activity.js";
import type { Executor } from "../db/pool.js";

const COLS = `id, title, category_id AS "categoryId", start_time AS "startTime", end_time AS "endTime",
  kind, weekdays, event_date AS "eventDate", position`;

const values = (d: ActivityDraft) =>
  [d.categoryId, d.title, d.startTime, d.endTime, d.kind, d.weekdays, d.eventDate, d.position];

export class PgActivityRepository implements ActivityRepository {
  constructor(private readonly db: Executor) {}

  async list(userId: number) {
    return (await this.db.query<Activity>(`SELECT ${COLS} FROM activities WHERE user_id = $1 ORDER BY start_time, position, id`, [userId])).rows;
  }
  async count(userId: number) {
    return Number((await this.db.query("SELECT count(*) AS n FROM activities WHERE user_id = $1", [userId])).rows[0].n);
  }
  async listForRange(userId: number, from: string, to: string) {
    return (await this.db.query<Activity>(
      `SELECT ${COLS} FROM activities WHERE user_id = $1 AND (kind = 'routine' OR event_date BETWEEN $2 AND $3)`,
      [userId, from, to])).rows;
  }
  async listRoutinesOn(userId: number, weekday: number) {
    return (await this.db.query<Activity>(
      `SELECT ${COLS} FROM activities WHERE user_id = $1 AND kind = 'routine' AND $2 = ANY(weekdays) ORDER BY start_time, position, id`,
      [userId, weekday])).rows;
  }
  async findById(userId: number, id: number) {
    return (await this.db.query<Activity>(`SELECT ${COLS} FROM activities WHERE id = $1 AND user_id = $2`, [id, userId])).rows[0] ?? null;
  }
  async create(userId: number, d: ActivityDraft) {
    const { rows } = await this.db.query<Activity>(
      `INSERT INTO activities (user_id, category_id, title, start_time, end_time, kind, weekdays, event_date, position)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING ${COLS}`, [userId, ...values(d)]);
    return rows[0];
  }
  async update(userId: number, id: number, d: ActivityDraft) {
    const { rows } = await this.db.query<Activity>(
      `UPDATE activities SET category_id = $3, title = $4, start_time = $5, end_time = $6, kind = $7,
         weekdays = $8, event_date = $9, position = $10
       WHERE id = $1 AND user_id = $2 RETURNING ${COLS}`, [id, userId, ...values(d)]);
    return rows[0];
  }
  async remove(userId: number, id: number) {
    return (await this.db.query("DELETE FROM activities WHERE id = $1 AND user_id = $2", [id, userId])).rowCount! > 0;
  }
  async removeWeekdays(userId: number, weekdays: number[]) {
    await this.db.query(
      `UPDATE activities SET weekdays = ARRAY(SELECT unnest(weekdays) EXCEPT SELECT unnest($2::smallint[]) ORDER BY 1)
       WHERE user_id = $1 AND kind = 'routine' AND weekdays && $2::smallint[]`, [userId, weekdays]);
    await this.db.query("DELETE FROM activities WHERE user_id = $1 AND kind = 'routine' AND cardinality(weekdays) = 0", [userId]);
  }
}
