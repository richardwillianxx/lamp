import { http } from "../../shared/api/http";
import type { Theme, User } from "../../entities/types";

export const authApi = {
  me: () => http.get<{ user: User }>("/api/auth/me"),
  login: (email: string, pin: string) => http.post<{ user: User }>("/api/auth/login", { email, pin }),
  register: (name: string, email: string, pin: string) => http.post<{ user: User }>("/api/auth/register", { name, email, pin }),
  logout: () => http.post("/api/auth/logout"),
  logoutEverywhere: () => http.post("/api/auth/logout-all"),
  changePin: (current: string, next: string) => http.post("/api/auth/pin", { current, next }),
  updateProfile: (p: { name?: string; theme?: Theme }) => http.patch<{ user: User }>("/api/auth/me", p),
};
