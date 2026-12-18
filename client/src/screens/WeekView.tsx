import type { AgendaDay, Category } from "../types";
import { WEEKDAY_NAME, shortDate, today } from "../dates";

interface Props {
  days: AgendaDay[];
  categories: Map<number, Category>;
  selected: string;
  onPick: (date: string) => void;
  onCopy: (weekday: number) => void;
}

export function WeekView({ days, categories, selected, onPick, onCopy }: Props) {
  const color = (id: number | null) => categories.get(id ?? -1)?.color ?? "#9AA3B5";
  return (
    <>
      {/* celular: lista de dias */}
      <div className="weeklist">
        {days.map((d) => {
          const done = d.items.filter((i) => i.status === "done").length;
          const total = d.items.length;
          return (
            <div key={d.date} className={"wk" + (d.date === selected ? " sel" : "")} role="button" tabIndex={0} onClick={() => onPick(d.date)}>
              <div className="wkh">
                <b>{WEEKDAY_NAME[d.weekday]}</b>
                <span>{shortDate(d.date)}{d.date === today() ? " · hoje" : ""}</span>
                {d.items.some((i) => i.kind === "event") && <span className="star">★</span>}
                <span className="wkc">{done}/{total}</span>
              </div>
              <div className="wkbar"><div style={{ width: total ? `${(done / total) * 100}%` : 0 }} /></div>
              <div className="wkd">{d.items.map((i) => <i key={i.id} style={{ background: color(i.categoryId) }} />)}</div>
              {total > 0 && (
                <button className="wkcopy" onClick={(e) => { e.stopPropagation(); onCopy(d.weekday); }}>Copiar este dia ›</button>
              )}
            </div>
          );
        })}
      </div>
      {/* computador: 7 colunas */}
      <div className="weekgrid">
        {days.map((d) => (
          <div key={d.date} className={"dcol" + (d.date === today() ? " today" : "")}>
            <button className="dch" onClick={() => onPick(d.date)}><b>{WEEKDAY_NAME[d.weekday].slice(0, 3)}</b><span>{shortDate(d.date)}</span></button>
            {d.items.map((i) => (
              <button key={i.id} className={"dk" + (i.status === "done" ? " done" : "") + (i.kind === "event" ? " ev" : "")}
                style={{ borderLeft: `4px solid ${color(i.categoryId)}` }} onClick={() => onPick(d.date)}>
                <span className="t">{i.startTime}</span>
                <b>{i.kind === "event" && <span className="star">★ </span>}{i.title}</b>
                {i.status === "late" && <span className="chip late" style={{ alignSelf: "flex-start" }}>Atrasado</span>}
              </button>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
