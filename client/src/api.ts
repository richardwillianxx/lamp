import type { Activity, AgendaDay, Category, LateItem, Status, Theme, User } from "./types";

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

async function call<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    credentials: "include",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? "Algo deu errado");
  return data as T;
}

export type ActivityInput = Omit<Activity, "id" | "position"> & { position?: number };

export const api = {
  me: () => call<{ user: User }>("GET", "/api/auth/me"),
  login: (email: string, password: string) => call<{ user: User }>("POST", "/api/auth/login", { email, password }),
  register: (name: string, email: string, password: string) => call<{ user: User }>("POST", "/api/auth/register", { name, email, password }),
  logout: () => call("POST", "/api/auth/logout"),
  setTheme: (theme: Theme) => call<{ user: User }>("PATCH", "/api/auth/me", { theme }),

  categories: () => call<{ categories: Category[] }>("GET", "/api/categories"),
  createCategory: (c: Pick<Category, "name" | "color" | "icon">) => call<{ category: Category }>("POST", "/api/categories", c),
  updateCategory: (id: number, c: Partial<Category>) => call<{ category: Category }>("PATCH", `/api/categories/${id}`, c),
  deleteCategory: (id: number) => call("DELETE", `/api/categories/${id}`),

  agenda: (from: string, to: string) => call<{ days: AgendaDay[] }>("GET", `/api/activities/agenda?from=${from}&to=${to}`),
  late: () => call<{ late: LateItem[] }>("GET", "/api/activities/late"),
  createActivity: (a: ActivityInput) => call<{ activity: Activity }>("POST", "/api/activities", a),
  updateActivity: (id: number, a: Partial<ActivityInput>) => call<{ activity: Activity }>("PATCH", `/api/activities/${id}`, a),
  deleteActivity: (id: number) => call("DELETE", `/api/activities/${id}`),
  setStatus: (id: number, day: string, status: Status) => call("PUT", `/api/activities/${id}/status`, { day, status }),
  copyDay: (from: number, to: number[], mode: "replace" | "merge") => call<{ copied: number }>("POST", "/api/activities/copy-day", { from, to, mode }),
};
