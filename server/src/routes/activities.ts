import { Router } from "express";
import { z } from "zod";
import { pool, query } from "../db.js";
import { uid } from "../auth.js";
import { DAY_RE, addDays, daysBetween, weekdayOf } from "../dates.js";

export const activitiesRouter = Router();

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Horário inválido (use HH:MM)");
const day = z.string().regex(DAY_RE, "Data inválida (use AAAA-MM-DD)");
const weekdays = z.array(z.number().int().min(0).max(6)).max(7);

const baseSchema = z.object({
  title: z.string().trim().min(1, "Dê um nome").max(120),
  categoryId: z.number().int().nullable().optional(),
  startTime: time,
  endTime: time.nullable().optional(),
  kind: z.enum(["routine", "event"]),
  weekdays: weekdays.optional(),
  eventDate: day.nullable().optional(),
  position: z.number().int().optional(),
});

function checkKind(b: { kind?: string; weekdays?: number[]; eventDate?: string | null }) {
  if (b.kind === "routine" && (!b.weekdays || b.weekdays.length === 0)) return "Escolha pelo menos um dia da semana";
  if (b.kind === "event" && !b.eventDate) return "Escolha a data do evento";
  return null;
}

const COLS = `a.id, a.title, a.category_id AS "categoryId", a.start_time AS "startTime", a.end_time AS "endTime",
  a.kind, a.weekdays, a.event_date AS "eventDate", a.position`;

async function ownsCategory(userId: number, categoryId: number | null | undefined) {
  if (categoryId == null) return true;
  return (await query("SELECT 1 FROM categories WHERE id = $1 AND user_id = $2", [categoryId, userId])).length > 0;
}

activitiesRouter.get("/", async (req, res) => {
  const rows = await query(`SELECT ${COLS} FROM activities a WHERE a.user_id = $1 ORDER BY a.start_time, a.position, a.id`, [uid(req)]);
  res.json({ activities: rows });
});

activitiesRouter.post("/", async (req, res) => {
  const b = baseSchema.parse(req.body);
  const err = checkKind(b);
  if (err) return res.status(400).json({ error: err });
  if (!(await ownsCategory(uid(req), b.categoryId))) return res.status(400).json({ error: "Categoria inválida" });
  const [row] = await query(
    `INSERT INTO activities (user_id, category_id, title, start_time, end_time, kind, weekdays, event_date, position)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING id, title, category_id AS "categoryId", start_time AS "startTime", end_time AS "endTime", kind, weekdays, event_date AS "eventDate", position`,
    [uid(req), b.categoryId ?? null, b.title, b.startTime, b.endTime ?? null, b.kind,
     b.kind === "routine" ? [...new Set(b.weekdays)].sort() : [], b.kind === "event" ? b.eventDate : null, b.position ?? 0],
  );
  res.status(201).json({ activity: row });
});

activitiesRouter.patch("/:id", async (req, res) => {
  const b = baseSchema.partial().parse(req.body);
  const [cur] = await query(`SELECT ${COLS} FROM activities a WHERE a.id = $1 AND a.user_id = $2`, [Number(req.params.id), uid(req)]);
  if (!cur) return res.status(404).json({ error: "Atividade não encontrada" });
  const next = { ...cur, ...Object.fromEntries(Object.entries(b).filter(([, v]) => v !== undefined)) };
  const err = checkKind(next);
  if (err) return res.status(400).json({ error: err });
  if (!(await ownsCategory(uid(req), next.categoryId))) return res.status(400).json({ error: "Categoria inválida" });
  const [row] = await query(
    `UPDATE activities SET title = $3, category_id = $4, start_time = $5, end_time = $6, kind = $7, weekdays = $8, event_date = $9, position = $10
     WHERE id = $1 AND user_id = $2
     RETURNING id, title, category_id AS "categoryId", start_time AS "startTime", end_time AS "endTime", kind, weekdays, event_date AS "eventDate", position`,
    [cur.id, uid(req), next.title, next.categoryId, next.startTime, next.endTime, next.kind,
     next.kind === "routine" ? [...new Set<number>(next.weekdays)].sort() : [], next.kind === "event" ? next.eventDate : null, next.position],
  );
  res.json({ activity: row });
});

activitiesRouter.delete("/:id", async (req, res) => {
  const rows = await query("DELETE FROM activities WHERE id = $1 AND user_id = $2 RETURNING id", [Number(req.params.id), uid(req)]);
  if (!rows.length) return res.status(404).json({ error: "Atividade não encontrada" });
  res.json({ ok: true });
});

// Copia as atividades de rotina de um dia da semana para outros dias.
const copySchema = z.object({
  from: z.number().int().min(0).max(6),
  to: weekdays.min(1),
  mode: z.enum(["replace", "merge"]),
});

activitiesRouter.post("/copy-day", async (req, res) => {
  const b = copySchema.parse(req.body);
  const targets = [...new Set(b.to.filter((d) => d !== b.from))].sort();
  if (!targets.length) return res.status(400).json({ error: "Escolha outro dia" });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows: source } = await client.query(
      "SELECT category_id, title, start_time, end_time, position FROM activities WHERE user_id = $1 AND kind = 'routine' AND $2 = ANY(weekdays)",
      [uid(req), b.from],
    );
    if (b.mode === "replace") {
      await client.query(
        `UPDATE activities SET weekdays = ARRAY(SELECT unnest(weekdays) EXCEPT SELECT unnest($2::smallint[]) ORDER BY 1)
         WHERE user_id = $1 AND kind = 'routine' AND weekdays && $2::smallint[]`,
        [uid(req), targets],
      );
      await client.query("DELETE FROM activities WHERE user_id = $1 AND kind = 'routine' AND cardinality(weekdays) = 0", [uid(req)]);
    }
    for (const s of source) {
      await client.query(
        `INSERT INTO activities (user_id, category_id, title, start_time, end_time, kind, weekdays, position)
         VALUES ($1, $2, $3, $4, $5, 'routine', $6, $7)`,
        [uid(req), s.category_id, s.title, s.start_time, s.end_time, targets, s.position],
      );
    }
    await client.query("COMMIT");
    res.json({ copied: source.length, to: targets });
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
});

// Agenda: lista cada dia entre from e to, com as atividades daquele dia e o status (feito/atrasado).
activitiesRouter.get("/agenda", async (req, res) => {
  const { from, to } = z.object({ from: day, to: day }).parse(req.query);
  const span = daysBetween(from, to);
  if (span < 0 || span > 62) return res.status(400).json({ error: "Período inválido (máximo 62 dias)" });

  const acts = await query(
    `SELECT ${COLS} FROM activities a WHERE a.user_id = $1 AND (a.kind = 'routine' OR a.event_date BETWEEN $2 AND $3)`,
    [uid(req), from, to],
  );
  const logs = await query(
    `SELECT l.activity_id AS "activityId", l.day, l.status FROM activity_logs l
     JOIN activities a ON a.id = l.activity_id WHERE a.user_id = $1 AND l.day BETWEEN $2 AND $3`,
    [uid(req), from, to],
  );
  const statusOf = new Map(logs.map((l) => [`${l.activityId}|${l.day}`, l.status]));

  const days = [];
  for (let i = 0; i <= span; i++) {
    const d = addDays(from, i);
    const wd = weekdayOf(d);
    const items = acts
      .filter((a) => (a.kind === "routine" ? a.weekdays.includes(wd) : a.eventDate === d))
      .sort((x, y) => x.startTime.localeCompare(y.startTime) || x.position - y.position || x.id - y.id)
      .map((a) => ({ ...a, status: statusOf.get(`${a.id}|${d}`) ?? null }));
    days.push({ date: d, weekday: wd, items });
  }
  res.json({ days });
});

// Marca uma ocorrência como feita ou atrasada (status null limpa).
const logSchema = z.object({ day, status: z.enum(["done", "late"]).nullable() });

activitiesRouter.put("/:id/status", async (req, res) => {
  const b = logSchema.parse(req.body);
  const [a] = await query("SELECT id FROM activities WHERE id = $1 AND user_id = $2", [Number(req.params.id), uid(req)]);
  if (!a) return res.status(404).json({ error: "Atividade não encontrada" });
  if (b.status === null) {
    await query("DELETE FROM activity_logs WHERE activity_id = $1 AND day = $2", [a.id, b.day]);
  } else {
    await query(
      `INSERT INTO activity_logs (activity_id, day, status) VALUES ($1, $2, $3)
       ON CONFLICT (activity_id, day) DO UPDATE SET status = EXCLUDED.status, updated_at = now()`,
      [a.id, b.day, b.status],
    );
  }
  res.json({ ok: true, status: b.status });
});

// Lista o que está marcado como atrasado (para o aviso no topo e a tela de atrasados).
activitiesRouter.get("/late", async (req, res) => {
  const rows = await query(
    `SELECT a.id, a.title, a.start_time AS "startTime", a.category_id AS "categoryId", l.day
     FROM activity_logs l JOIN activities a ON a.id = l.activity_id
     WHERE a.user_id = $1 AND l.status = 'late' ORDER BY l.day DESC, a.start_time`,
    [uid(req)],
  );
  res.json({ late: rows });
});
