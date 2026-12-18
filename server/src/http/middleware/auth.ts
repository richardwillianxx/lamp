import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { AuthService } from "../../application/services/AuthService.js";
import { unauthorized } from "../../domain/errors.js";
import type { SessionCookie } from "../session.js";

declare module "express-serve-static-core" {
  interface Request { userId?: number }
}

/** Só deixa passar com sessão válida e ainda ativa (não encerrada em "sair de todos os aparelhos"). */
export function requireAuth(cookie: SessionCookie, auth: AuthService): RequestHandler {
  return async (req: Request, res: Response, next: NextFunction) => {
    const claims = cookie.read(req);
    if (!claims || !(await auth.validateSession(claims.userId, claims.sessionVersion))) {
      cookie.clear(res);
      return next(unauthorized());
    }
    req.userId = claims.userId;
    next();
  };
}

export function userId(req: Request): number {
  if (req.userId == null) throw unauthorized();
  return req.userId;
}
