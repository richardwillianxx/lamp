import type { RequestHandler } from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";

/** Cabeçalhos de segurança (API não serve HTML, então a política é a mais fechada). */
export const securityHeaders = helmet({
  contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
  crossOriginResourcePolicy: { policy: "same-origin" },
});

/** Limita tentativas de login/cadastro por IP (contra força bruta). */
export function authLimiter(max: number) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: max,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Muitas tentativas. Tente de novo em alguns minutos." },
  });
}

/** Limite geral por IP, contra abuso. */
export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Muitas requisições. Espere um pouco." },
});

/**
 * Proteção contra CSRF: pedidos que mudam dados precisam vir em JSON ou com o cabeçalho do app.
 * Um formulário de outro site não consegue mandar nenhum dos dois sem passar pelo CORS (que não liberamos).
 */
export const requireJson: RequestHandler = (req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  if (req.is("application/json") || req.get("x-requested-with") === "lampada") return next();
  res.status(415).json({ error: "Envie os dados em JSON" });
};
