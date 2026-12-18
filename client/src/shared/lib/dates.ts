// Datas no formato "AAAA-MM-DD", no fuso do aparelho. Semana começa na segunda (0 = segunda).
export const WEEKDAY_SHORT = ["S", "T", "Q", "Q", "S", "S", "D"];
export const WEEKDAY_NAME = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
export const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

export function toDay(d: Date) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function fromDay(s: string) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}
export const today = () => toDay(new Date());
export function addDays(s: string, n: number) {
  const d = fromDay(s);
  d.setDate(d.getDate() + n);
  return toDay(d);
}
export const weekdayOf = (s: string) => (fromDay(s).getDay() + 6) % 7;
export const startOfWeek = (s: string) => addDays(s, -weekdayOf(s));
export function startOfMonth(s: string) {
  const d = fromDay(s);
  return toDay(new Date(d.getFullYear(), d.getMonth(), 1));
}
export function endOfMonth(s: string) {
  const d = fromDay(s);
  return toDay(new Date(d.getFullYear(), d.getMonth() + 1, 0));
}
export function addMonths(s: string, n: number) {
  const d = fromDay(s);
  return toDay(new Date(d.getFullYear(), d.getMonth() + n, 1));
}
export function nowMinutes() {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}
export const minutesOf = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
export function longDate(s: string) {
  const d = fromDay(s);
  return `${WEEKDAY_NAME[weekdayOf(s)]}, ${d.getDate()} de ${MONTHS[d.getMonth()]}`;
}
export function shortDate(s: string) {
  const d = fromDay(s);
  return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
}
export function timeOf(min: number) {
  const m = Math.max(0, Math.min(23 * 60 + 59, min));
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}
