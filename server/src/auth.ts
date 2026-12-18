import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

const COOKIE = "lampada_session";
const MAX_AGE_DAYS = 30;

function secret() {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error("JWT_SECRET não configurado");
  return s;
}

export function setSession(res: Response, userId: number) {
  const token = jwt.sign({ uid: userId }, secret(), { expiresIn: `${MAX_AGE_DAYS}d` });
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: MAX_AGE_DAYS * 24 * 60 * 60 * 1000,
    path: "/",
  });
}

export function clearSession(res: Response) {
  res.clearCookie(COOKIE, { path: "/" });
}

export interface AuthedRequest extends Request {
  userId: number;
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.[COOKIE];
  if (!token) return res.status(401).json({ error: "Faça login" });
  try {
    const payload = jwt.verify(token, secret()) as { uid: number };
    (req as AuthedRequest).userId = payload.uid;
    next();
  } catch {
    clearSession(res);
    res.status(401).json({ error: "Sessão expirada" });
  }
}

export const uid = (req: Request) => (req as AuthedRequest).userId;
