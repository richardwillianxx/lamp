export type Theme = "light" | "dark" | "system";

export interface User {
  id: number;
  name: string;
  email: string;
  theme: Theme;
}

/** Só a camada de aplicação vê o hash e a versão da sessão; nunca vão para a resposta HTTP. */
export interface UserCredentials {
  id: number;
  passwordHash: string;
  sessionVersion: number;
}

export const MIN_PASSWORD = 8;
