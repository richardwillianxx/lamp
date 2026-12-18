export type Theme = "light" | "dark" | "system";

export interface User {
  id: number;
  name: string;
  email: string;
  theme: Theme;
  createdAt: string;
}

/** Só a camada de aplicação vê o hash e a versão da sessão; nunca vão para a resposta HTTP. */
export interface UserCredentials {
  id: number;
  passwordHash: string;
  sessionVersion: number;
  failedAttempts: number;
  lockedUntil: Date | null;
}

/** O acesso é por PIN de 6 números. */
export const PIN_RE = /^\d{6}$/;
export const isValidPin = (p: string) => PIN_RE.test(p);

/** Depois de MAX_FAILED_ATTEMPTS PINs errados, a conta fica bloqueada por LOCK_MINUTES. */
export const MAX_FAILED_ATTEMPTS = 5;
export const LOCK_MINUTES = 15;
