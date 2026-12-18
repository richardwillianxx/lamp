import { useMemo, useState } from "react";
import { MONTHS, addDays, addMonths, endOfMonth, fromDay, longDate, shortDate, startOfMonth, startOfWeek, today } from "../../shared/lib/dates";

export type View = "Dia" | "Semana" | "Mês";
export const VIEWS: View[] = ["Dia", "Semana", "Mês"];

/** Qual visão e qual data estão abertas, e o período que precisa ser carregado. */
export function useCalendarNav() {
  const [view, setView] = useState<View>("Dia");
  const [date, setDate] = useState(today());

  const range = useMemo(() => {
    if (view === "Mês") return { from: startOfMonth(date), to: endOfMonth(date) };
    const from = startOfWeek(date);
    return { from, to: addDays(from, 6) };
  }, [view, date]);

  const title = useMemo(() => {
    if (view === "Dia") return longDate(date);
    if (view === "Semana") return `${shortDate(range.from)} – ${shortDate(range.to)}`;
    const d = fromDay(date);
    const m = MONTHS[d.getMonth()];
    return `${m[0].toUpperCase()}${m.slice(1)} ${d.getFullYear()}`;
  }, [view, date, range.from, range.to]);

  function step(n: number) {
    if (view === "Dia") setDate(addDays(date, n));
    else if (view === "Semana") setDate(addDays(date, 7 * n));
    else setDate(addMonths(date, n));
  }

  /** Abre um dia na visão Dia. */
  function openDay(d: string) {
    setDate(d);
    setView("Dia");
  }

  return { view, setView, date, setDate, range, title, step, openDay };
}
