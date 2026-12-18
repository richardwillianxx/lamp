import { http } from "../../shared/api/http";
import type { Activity, AgendaDay, LateItem, Status } from "../../entities/types";

export type ActivityInput = Omit<Activity, "id" | "position"> & { position?: number };

export const activitiesApi = {
  agenda: (from: string, to: string) => http.get<{ days: AgendaDay[] }>(`/api/activities/agenda?from=${from}&to=${to}`),
  late: () => http.get<{ late: LateItem[] }>("/api/activities/late"),
  create: (a: ActivityInput) => http.post<{ activity: Activity }>("/api/activities", a),
  update: (id: number, a: Partial<ActivityInput>) => http.patch<{ activity: Activity }>(`/api/activities/${id}`, a),
  remove: (id: number) => http.delete(`/api/activities/${id}`),
  setStatus: (id: number, day: string, status: Status) => http.put(`/api/activities/${id}/status`, { day, status }),
  copyDay: (from: number, to: number[], mode: "replace" | "merge") =>
    http.post<{ copied: number }>("/api/activities/copy-day", { from, to, mode }),
  move: (id: number, from: string, to: string) => http.post<{ activity: Activity }>(`/api/activities/${id}/move`, { from, to }),
  reorder: (day: string, ids: number[]) => http.post<{ changed: number }>("/api/activities/reorder", { day, ids }),
};
