// Datas "AAAA-MM-DD" e horários "HH:MM", sem fuso horário.
export const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export type Day = string;
export type Time = string;
/** 0 = segunda ... 6 = domingo */
export type Weekday = number;

const parse = (s: Day) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const fmt = (d: Date) => d.toISOString().slice(0, 10);

export function isValidDay(s: string) {
  return DAY_RE.test(s) && fmt(parse(s)) === s;
}
export function addDays(s: Day, n: number): Day {
  const d = parse(s);
  d.setUTCDate(d.getUTCDate() + n);
  return fmt(d);
}
export function weekdayOf(s: Day): Weekday {
  return (parse(s).getUTCDay() + 6) % 7;
}
export function daysBetween(from: Day, to: Day) {
  return Math.round((parse(to).getTime() - parse(from).getTime()) / 86_400_000);
}
export function toMinutes(t: Time) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}
export function fromMinutes(min: number): Time {
  const m = Math.max(0, Math.min(23 * 60 + 59, min));
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}
