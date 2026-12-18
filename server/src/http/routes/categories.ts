import { Router } from "express";
import type { CategoryService } from "../../application/services/CategoryService.js";
import { userId } from "../middleware/auth.js";
import { categoryPatchSchema, categorySchema, id } from "../schemas/index.js";

export function categoryRoutes(categories: CategoryService) {
  const r = Router();
  r.get("/", async (req, res) => res.json({ categories: await categories.list(userId(req)) }));
  r.post("/", async (req, res) => res.status(201).json({ category: await categories.create(userId(req), categorySchema.parse(req.body)) }));
  r.patch("/:id", async (req, res) =>
    res.json({ category: await categories.update(userId(req), id.parse(req.params.id), categoryPatchSchema.parse(req.body)) }));
  r.delete("/:id", async (req, res) => {
    await categories.remove(userId(req), id.parse(req.params.id));
    res.json({ ok: true });
  });
  return r;
}
