import type { ActivityLogRepository, LateEntry, StatusEntry } from "../../application/ports.js";
import type { Status } from "../../domain/activity.js";
import type { Executor } from "../db/pool.js";

export class PgActivityLogRepository implements ActivityLogRepository {
  constructor(private readonly db: Executor) {}

  async listForRange(userId: number, from: string, to: string) {
    return (await this.db.query<StatusEntry>(
      `SELECT l.activity_id AS "activityId", l.day, l.status FROM activity_logs l
       JOIN activities a ON a.id = l.activity_id WHERE a.user_id = $1 AND l.day BETWEEN $2 AND $3`,
      [userId, from, to])).rows;
  }
  async set(activityId: number, day: string, status: Status) {
    await this.db.query(
      `INSERT INTO activity_logs (activity_id, day, status) VALUES ($1, $2, $3)
       ON CONFLICT (activity_id, day) DO UPDATE SET status = EXCLUDED.status, updated_at = now()`,
      [activityId, day, status]);
  }
  async clear(activityId: number, day: string) {
    await this.db.query("DELETE FROM activity_logs WHERE activity_id = $1 AND day = $2", [activityId, day]);
  }
  async listLate(userId: number) {
    return (await this.db.query<LateEntry>(
      `SELECT a.id, a.title, a.start_time AS "startTime", a.category_id AS "categoryId", l.day
       FROM activity_logs l JOIN activities a ON a.id = l.activity_id
       WHERE a.user_id = $1 AND l.status = 'late' ORDER BY l.day DESC, a.start_time LIMIT 200`, [userId])).rows;
  }
  async reassign(fromId: number, toId: number, day: string) {
    if (fromId === toId) return;
    await this.db.query("UPDATE activity_logs SET activity_id = $2 WHERE activity_id = $1 AND day = $3", [fromId, toId, day]);
  }
}
