import jwt from "jsonwebtoken";

export interface SessionClaims { userId: number; sessionVersion: number }

export interface SessionTokens {
  sign(claims: SessionClaims): string;
  verify(token: string): SessionClaims | null;
  readonly maxAgeMs: number;
}

export class JwtSessionTokens implements SessionTokens {
  readonly maxAgeMs: number;

  constructor(private readonly secret: string, days = 30) {
    this.maxAgeMs = days * 24 * 60 * 60 * 1000;
  }

  sign({ userId, sessionVersion }: SessionClaims) {
    return jwt.sign({ sv: sessionVersion }, this.secret, {
      subject: String(userId), expiresIn: Math.floor(this.maxAgeMs / 1000), algorithm: "HS256",
    });
  }

  verify(token: string): SessionClaims | null {
    try {
      const p = jwt.verify(token, this.secret, { algorithms: ["HS256"] }) as jwt.JwtPayload;
      const userId = Number(p.sub);
      if (!Number.isInteger(userId) || typeof p.sv !== "number") return null;
      return { userId, sessionVersion: p.sv };
    } catch {
      return null;
    }
  }
}
