export type Theme = "light" | "dark" | "system";
export type Status = "done" | "late" | null;

export interface User { id: number; name: string; email: string; theme: Theme; createdAt: string }
export interface Category { id: number; name: string; color: string; icon: string; position: number }
export interface Activity {
  id: number;
  title: string;
  categoryId: number | null;
  startTime: string;
  endTime: string | null;
  kind: "routine" | "event";
  weekdays: number[];
  eventDate: string | null;
  position: number;
}
export interface AgendaItem extends Activity { status: Status }
export interface AgendaDay { date: string; weekday: number; items: AgendaItem[] }
export interface LateItem { id: number; title: string; startTime: string; categoryId: number | null; day: string }
