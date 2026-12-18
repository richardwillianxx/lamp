import { Router } from "express";
import type { ActivityService } from "../../application/services/ActivityService.js";
import type { AgendaService } from "../../application/services/AgendaService.js";
import { userId } from "../middleware/auth.js";
import {
  activityPatchSchema, activitySchema, copyDaySchema, id, moveSchema, rangeSchema, reorderSchema, statusSchema,
} from "../schemas/index.js";

export function activityRoutes(activities: ActivityService, agenda: AgendaService) {
  const r = Router();

  // agenda (leitura por período) e status
  r.get("/agenda", async (req, res) => {
    const q = rangeSchema.parse(req.query);
    res.json({ days: await agenda.range(userId(req), q.from, q.to) });
  });
  r.get("/late", async (req, res) => res.json({ late: await agenda.late(userId(req)) }));
  r.put("/:id/status", async (req, res) => {
    const b = statusSchema.parse(req.body);
    res.json({ ok: true, status: await agenda.setStatus(userId(req), id.parse(req.params.id), b.day, b.status) });
  });

  // ações de organização
  r.post("/copy-day", async (req, res) => {
    const b = copyDaySchema.parse(req.body);
    res.json(await activities.copyDay(userId(req), b.from, b.to, b.mode));
  });
  r.post("/reorder", async (req, res) => {
    const b = reorderSchema.parse(req.body);
    res.json(await activities.reorder(userId(req), b.day, b.ids));
  });
  r.post("/:id/move", async (req, res) => {
    const b = moveSchema.parse(req.body);
    res.json({ activity: await activities.move(userId(req), id.parse(req.params.id), b.from, b.to) });
  });

  // CRUD
  r.get("/", async (req, res) => res.json({ activities: await activities.list(userId(req)) }));
  r.post("/", async (req, res) => res.status(201).json({ activity: await activities.create(userId(req), activitySchema.parse(req.body)) }));
  r.patch("/:id", async (req, res) =>
    res.json({ activity: await activities.update(userId(req), id.parse(req.params.id), activityPatchSchema.parse(req.body)) }));
  r.delete("/:id", async (req, res) => {
    await activities.remove(userId(req), id.parse(req.params.id));
    res.json({ ok: true });
  });

  return r;
}
