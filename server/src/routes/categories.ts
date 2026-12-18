import { Router } from "express";
import { z } from "zod";
import { query } from "../db.js";
import { uid } from "../auth.js";

export const categoriesRouter = Router();

const color = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida");
const createSchema = z.object({
  name: z.string().trim().min(1).max(40),
  color,
  icon: z.string().trim().min(1).max(8).default("•"),
});

categoriesRouter.get("/", async (req, res) => {
  const rows = await query("SELECT id, name, color, icon, position FROM categories WHERE user_id = $1 ORDER BY position, id", [uid(req)]);
  res.json({ categories: rows });
});

categoriesRouter.post("/", async (req, res) => {
  const b = createSchema.parse(req.body);
  const [row] = await query(
    `INSERT INTO categories (user_id, name, color, icon, position)
     VALUES ($1, $2, $3, $4, COALESCE((SELECT MAX(position) + 1 FROM categories WHERE user_id = $1), 0))
     RETURNING id, name, color, icon, position`,
    [uid(req), b.name, b.color, b.icon],
  );
  res.status(201).json({ category: row });
});

categoriesRouter.patch("/:id", async (req, res) => {
  const b = createSchema.partial().parse(req.body);
  const [row] = await query(
    `UPDATE categories SET name = COALESCE($3, name), color = COALESCE($4, color), icon = COALESCE($5, icon)
     WHERE id = $1 AND user_id = $2 RETURNING id, name, color, icon, position`,
    [Number(req.params.id), uid(req), b.name ?? null, b.color ?? null, b.icon ?? null],
  );
  if (!row) return res.status(404).json({ error: "Categoria não encontrada" });
  res.json({ category: row });
});

categoriesRouter.delete("/:id", async (req, res) => {
  const rows = await query("DELETE FROM categories WHERE id = $1 AND user_id = $2 RETURNING id", [Number(req.params.id), uid(req)]);
  if (!rows.length) return res.status(404).json({ error: "Categoria não encontrada" });
  res.json({ ok: true });
});
