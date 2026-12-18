import type { AgendaDay, Category } from "../types";
import { WEEKDAY_SHORT, fromDay, shortDate, today, weekdayOf } from "../dates";

interface Props {
  days: AgendaDay[];
  categories: Map<number, Category>;
  selected: string;
  onPick: (date: string) => void;
}

export function MonthView({ days, categories, selected, onPick }: Props) {
  if (!days.length) return <div className="empty">Carregando…</div>;
  const blanks = weekdayOf(days[0].date);
  const events = days.flatMap((d) => d.items.filter((i) => i.kind === "event").map((i) => ({ ...i, date: d.date })));
  return (
    <>
      <div className="mh">{WEEKDAY_SHORT.map((w, i) => <span key={i}>{w}</span>)}</div>
      <div className="mgrid">
        {Array.from({ length: blanks }, (_, i) => <div key={"b" + i} className="mc out" />)}
        {days.map((d) => {
          const colors = [...new Set(d.items.map((i) => categories.get(i.categoryId ?? -1)?.color ?? "#9AA3B5"))].slice(0, 6);
          return (
            <button key={d.date} className={"mc" + (d.date === selected ? " sel" : "") + (d.date === today() ? " today" : "")} onClick={() => onPick(d.date)}>
              <b>{fromDay(d.date).getDate()}</b>
              {d.items.some((i) => i.kind === "event") && <span className="star">★</span>}
              <div className="mdots">{colors.map((c) => <i key={c} style={{ background: c }} />)}</div>
            </button>
          );
        })}
      </div>
      <div className="sub">Eventos do mês</div>
      {events.length === 0 && <div className="muted small">Nenhum evento especial neste mês.</div>}
      {events.map((e) => (
        <button key={e.id} className="evl" onClick={() => onPick(e.date)}>
          <span className="star">★</span> {shortDate(e.date)} · {e.title}, {e.startTime}
        </button>
      ))}
    </>
  );
}
