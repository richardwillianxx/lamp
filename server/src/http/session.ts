import type { Request, Response } from "express";
import type { SessionTokens } from "../infra/security/JwtSessionTokens.js";

export const SESSION_COOKIE = "lampada_session";

/** Cookie httpOnly (o JavaScript da página não lê), SameSite e Secure em produção. */
export class SessionCookie {
  constructor(private readonly tokens: SessionTokens, private readonly secure: boolean) {}

  set(res: Response, userId: number, sessionVersion: number) {
    res.cookie(SESSION_COOKIE, this.tokens.sign({ userId, sessionVersion }), {
      httpOnly: true, sameSite: "lax", secure: this.secure, maxAge: this.tokens.maxAgeMs, path: "/",
    });
  }

  clear(res: Response) {
    res.clearCookie(SESSION_COOKIE, { httpOnly: true, sameSite: "lax", secure: this.secure, path: "/" });
  }

  read(req: Request) {
    const token = req.cookies?.[SESSION_COOKIE];
    return typeof token === "string" ? this.tokens.verify(token) : null;
  }
}
