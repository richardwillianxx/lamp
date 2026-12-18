import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { DomainError, type DomainErrorCode } from "../../domain/errors.js";

const STATUS: Record<DomainErrorCode, number> = {
  validation: 400, unauthorized: 401, not_found: 404, conflict: 409, limit: 422,
};

/** Traduz erros em respostas. Erros inesperados não vazam detalhes para o cliente. */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof DomainError) return res.status(STATUS[err.code]).json({ error: err.message });
  if (err instanceof ZodError) return res.status(400).json({ error: err.issues[0]?.message ?? "Dados inválidos" });
  if (err?.type === "entity.parse.failed") return res.status(400).json({ error: "JSON inválido" });
  if (err?.type === "entity.too.large") return res.status(413).json({ error: "Dados grandes demais" });
  console.error(err);
  res.status(500).json({ error: "Erro no servidor" });
};
