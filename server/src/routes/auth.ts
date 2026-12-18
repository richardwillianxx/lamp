import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { pool, query } from "../db.js";
import { setSession, clearSession, requireAuth, uid } from "../auth.js";
import { DEFAULT_CATEGORIES } from "../defaults.js";

export const authRouter = Router();

const registerSchema = z.object({
  name: z.string().trim().min(1, "Informe seu nome").max(80),
  email: z.string().trim().toLowerCase().email("E-mail inválido"),
  password: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres").max(200),
});

const publicUser = "id, name, email, theme";

authRouter.post("/register", async (req, res) => {
  const body = registerSchema.parse(req.body);
  const exists = await query("SELECT 1 FROM users WHERE email = $1", [body.email]);
  if (exists.length) return res.status(409).json({ error: "Já existe uma conta com esse e-mail" });

  const hash = await bcrypt.hash(body.password, 10);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows: [user] } = await client.query(
      `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING ${publicUser}`,
      [body.name, body.email, hash],
    );
    for (const [i, c] of DEFAULT_CATEGORIES.entries()) {
      await client.query(
        "INSERT INTO categories (user_id, name, color, icon, position) VALUES ($1, $2, $3, $4, $5)",
        [user.id, c.name, c.color, c.icon, i],
      );
    }
    await client.query("COMMIT");
    setSession(res, user.id);
    res.status(201).json({ user });
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase(),
  password: z.string(),
});

authRouter.post("/login", async (req, res) => {
  const body = loginSchema.parse(req.body);
  const [row] = await query("SELECT id, password_hash FROM users WHERE email = $1", [body.email]);
  const ok = row && (await bcrypt.compare(body.password, row.password_hash));
  if (!ok) return res.status(401).json({ error: "E-mail ou senha incorretos" });
  setSession(res, row.id);
  const [user] = await query(`SELECT ${publicUser} FROM users WHERE id = $1`, [row.id]);
  res.json({ user });
});

authRouter.post("/logout", (_req, res) => {
  clearSession(res);
  res.json({ ok: true });
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const [user] = await query(`SELECT ${publicUser} FROM users WHERE id = $1`, [uid(req)]);
  if (!user) return res.status(401).json({ error: "Faça login" });
  res.json({ user });
});

const prefsSchema = z.object({ theme: z.enum(["light", "dark", "system"]) });

authRouter.patch("/me", requireAuth, async (req, res) => {
  const body = prefsSchema.parse(req.body);
  const [user] = await query(`UPDATE users SET theme = $1 WHERE id = $2 RETURNING ${publicUser}`, [body.theme, uid(req)]);
  res.json({ user });
});
