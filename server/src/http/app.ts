import express from "express";
import cookieParser from "cookie-parser";
import type { Container } from "../container.js";
import { requireAuth } from "./middleware/auth.js";
import { errorHandler } from "./middleware/errors.js";
import { apiLimiter, authLimiter, requireJson, securityHeaders } from "./middleware/security.js";
import { authRoutes } from "./routes/auth.js";
import { categoryRoutes } from "./routes/categories.js";
import { activityRoutes } from "./routes/activities.js";

/** Monta o app HTTP a partir dos serviços já prontos (recebidos de fora). */
export function createApp(c: Container) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1); // atrás do proxy da Vercel: IP real para o limite de tentativas
  app.use(securityHeaders);
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());

  app.get("/api/health", (_req, res) => res.json({ ok: true }));

  const api = express.Router();
  if (c.config.NODE_ENV !== "test") api.use(apiLimiter);
  api.use(requireJson);
  const guard = requireAuth(c.cookie, c.services.auth);
  const limiter = c.config.NODE_ENV === "test" ? (_req: unknown, _res: unknown, next: () => void) => next() : authLimiter(c.config.AUTH_RATE_LIMIT);

  api.use("/auth", authRoutes(c.services.auth, c.cookie, guard, limiter));
  api.use("/categories", guard, categoryRoutes(c.services.categories));
  api.use("/activities", guard, activityRoutes(c.services.activities, c.services.agenda));
  api.use((_req, res) => res.status(404).json({ error: "Rota não encontrada" }));

  app.use("/api", api);
  app.use(errorHandler);
  return app;
}
