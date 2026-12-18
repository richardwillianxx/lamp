import type { AgendaDay } from "../../entities/types";
import { WEEKDAY_SHORT, fromDay, shortDate, today, weekdayOf } from "../../shared/lib/dates";
import { dropClass } from "../../shared/dnd/DragGhost";
import type { DragDrop } from "../../shared/dnd/useDragDrop";

interface Props {
  days: AgendaDay[];
  colorOf: (categoryId: number | null) => string;
  selected: string;
  dnd: DragDrop;
  onPick: (date: string) => void;
}

export function MonthView({ days, colorOf, selected, dnd, onPick }: Props) {
  if (!days.length) return <div className="empty">Carregando…</div>;
  const blanks = weekdayOf(days[0].date);
  const events = days.flatMap((d) => d.items.filter((i) => i.kind === "event").map((i) => ({ ...i, date: d.date })));
  return (
    <>
      <div className="mh">{WEEKDAY_SHORT.map((w, i) => <span key={i}>{w}</span>)}</div>
      <div className="mgrid">
        {Array.from({ length: blanks }, (_, i) => <div key={"b" + i} className="mc out" />)}
        {days.map((d) => {
          const colors = [...new Set(d.items.map((i) => colorOf(i.categoryId)))].slice(0, 6);
          return (
            <button key={d.date} data-drop-day={d.date}
              className={"mc" + (d.date === selected ? " sel" : "") + (d.date === today() ? " today" : "") + dropClass(dnd.drag, d.date)}
              onClick={() => onPick(d.date)}>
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
        <button key={e.id} className={"evl" + (dnd.drag?.item.id === e.id ? " dragging" : "")}
          onPointerDown={(p) => dnd.pressDown(p, { id: e.id, day: e.date, label: `★ ${e.title}`, color: colorOf(e.categoryId) }, p.pointerType === "mouse" ? "move" : "long-press")}
          onPointerMove={dnd.pressMove}
          onPointerUp={dnd.cancelPress}
          onContextMenu={(p) => p.preventDefault()}
          onClick={() => !dnd.justDropped() && onPick(e.date)}>
          <span className="star">★</span> {shortDate(e.date)} · {e.title}, {e.startTime}
        </button>
      ))}
      {events.length > 0 && <div className="muted small c" style={{ marginTop: 8 }}>Segure e arraste um evento para outro dia do calendário.</div>}
    </>
  );
}
