// Utilidades de data em "YYYY-MM-DD", sem fuso horário.
export const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function parseDay(s: string) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function fmtDay(d: Date) {
  return d.toISOString().slice(0, 10);
}

export function addDays(s: string, n: number) {
  const d = parseDay(s);
  d.setUTCDate(d.getUTCDate() + n);
  return fmtDay(d);
}

// 0 = segunda ... 6 = domingo
export function weekdayOf(s: string) {
  return (parseDay(s).getUTCDay() + 6) % 7;
}

export function daysBetween(from: string, to: string) {
  return Math.round((parseDay(to).getTime() - parseDay(from).getTime()) / 86400000);
}
