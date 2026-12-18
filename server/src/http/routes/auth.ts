import { Router } from "express";
import type { AuthService } from "../../application/services/AuthService.js";
import type { SessionCookie } from "../session.js";
import { userId } from "../middleware/auth.js";
import { loginSchema, pinSchema, profileSchema, registerSchema } from "../schemas/index.js";
import type { RequestHandler } from "express";

export function authRoutes(auth: AuthService, cookie: SessionCookie, guard: RequestHandler, limiter: RequestHandler) {
  const r = Router();

  r.post("/register", limiter, async (req, res) => {
    const s = await auth.register(registerSchema.parse(req.body));
    cookie.set(res, s.user.id, s.sessionVersion);
    res.status(201).json({ user: s.user });
  });

  r.post("/login", limiter, async (req, res) => {
    const b = loginSchema.parse(req.body);
    const s = await auth.login(b.email, b.pin);
    cookie.set(res, s.user.id, s.sessionVersion);
    res.json({ user: s.user });
  });

  r.post("/logout", (_req, res) => {
    cookie.clear(res);
    res.json({ ok: true });
  });

  r.post("/logout-all", guard, async (req, res) => {
    await auth.logoutEverywhere(userId(req));
    cookie.clear(res);
    res.json({ ok: true });
  });

  r.get("/me", guard, async (req, res) => {
    res.json({ user: await auth.me(userId(req)) });
  });

  r.patch("/me", guard, async (req, res) => {
    res.json({ user: await auth.updateProfile(userId(req), profileSchema.parse(req.body)) });
  });

  r.post("/pin", guard, limiter, async (req, res) => {
    const b = pinSchema.parse(req.body);
    const s = await auth.changePin(userId(req), b.current, b.next);
    cookie.set(res, s.user.id, s.sessionVersion); // continua logado aqui, sai dos outros aparelhos
    res.json({ ok: true });
  });

  return r;
}
