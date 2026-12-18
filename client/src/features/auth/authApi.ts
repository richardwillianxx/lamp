import { http } from "../../shared/api/http";
import type { Theme, User } from "../../entities/types";

export const authApi = {
  me: () => http.get<{ user: User }>("/api/auth/me"),
  login: (email: string, password: string) => http.post<{ user: User }>("/api/auth/login", { email, password }),
  register: (name: string, email: string, password: string) => http.post<{ user: User }>("/api/auth/register", { name, email, password }),
  logout: () => http.post("/api/auth/logout"),
  logoutEverywhere: () => http.post("/api/auth/logout-all"),
  changePassword: (current: string, next: string) => http.post("/api/auth/password", { current, next }),
  setTheme: (theme: Theme) => http.patch<{ user: User }>("/api/auth/me", { theme }),
};
