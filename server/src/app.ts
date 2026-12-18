import express, { type ErrorRequestHandler } from "express";
import cookieParser from "cookie-parser";
import { ZodError } from "zod";
import { requireAuth } from "./auth.js";
import { authRouter } from "./routes/auth.js";
import { categoriesRouter } from "./routes/categories.js";
import { activitiesRouter } from "./routes/activities.js";

export const app = express();
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", authRouter);
app.use("/api/categories", requireAuth, categoriesRouter);
app.use("/api/activities", requireAuth, activitiesRouter);

app.use("/api", (_req, res) => res.status(404).json({ error: "Rota não encontrada" }));

const onError: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    return res.status(400).json({ error: err.issues[0]?.message ?? "Dados inválidos" });
  }
  console.error(err);
  res.status(500).json({ error: "Erro no servidor" });
};
app.use(onError);
