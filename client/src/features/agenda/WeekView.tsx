import { Fragment } from "react";
import type { AgendaDay } from "../../entities/types";
import { WEEKDAY_NAME, shortDate, today } from "../../shared/lib/dates";
import { dropClass, showLineAt } from "../../shared/dnd/DragGhost";
import type { DragDrop } from "../../shared/dnd/useDragDrop";

interface Props {
  days: AgendaDay[];
  colorOf: (categoryId: number | null) => string;
  selected: string;
  dnd: DragDrop;
  onPick: (date: string) => void;
  onCopy: (weekday: number) => void;
}

export function WeekView({ days, colorOf, selected, dnd, onPick, onCopy }: Props) {
  const { drag } = dnd;
  return (
    <>
      {/* celular: lista de dias (cada dia recebe itens arrastados) */}
      <div className="weeklist">
        {days.map((d) => {
          const done = d.items.filter((i) => i.status === "done").length;
          const total = d.items.length;
          return (
            <div key={d.date} data-drop-day={d.date} className={"wk" + (d.date === selected ? " sel" : "") + dropClass(drag, d.date)}
              role="button" tabIndex={0} onClick={() => onPick(d.date)}>
              <div className="wkh">
                <b>{WEEKDAY_NAME[d.weekday]}</b>
                <span>{shortDate(d.date)}{d.date === today() ? " · hoje" : ""}</span>
                {d.items.some((i) => i.kind === "event") && <span className="star">★</span>}
                <span className="wkc">{done}/{total}</span>
              </div>
              <div className="wkbar"><div style={{ width: total ? `${(done / total) * 100}%` : 0 }} /></div>
              <div className="wkd">{d.items.map((i) => <i key={i.id} style={{ background: colorOf(i.categoryId) }} />)}</div>
              {total > 0 && <button className="wkcopy" onClick={(e) => { e.stopPropagation(); onCopy(d.weekday); }}>Copiar este dia ›</button>}
            </div>
          );
        })}
      </div>

      {/* computador: 7 colunas, arrastar entre colunas e dentro delas */}
      <div className="weekgrid">
        {days.map((d) => {
          let k = 0;
          return (
            <div key={d.date} data-drop-day={d.date} data-drop-list className={"dcol" + (d.date === today() ? " today" : "") + dropClass(drag, d.date)}>
              <button className="dch" onClick={() => onPick(d.date)}><b>{WEEKDAY_NAME[d.weekday].slice(0, 3)}</b><span>{shortDate(d.date)}</span></button>
              {d.items.map((i) => {
                const dragging = drag?.item.id === i.id && drag.item.day === d.date;
                const line = !dragging && showLineAt(drag, d.date, k++);
                return (
                  <Fragment key={i.id}>
                    {line && <div className="dropline" />}
                    <button data-drag-id={i.id}
                      className={"dk" + (i.status === "done" ? " done" : "") + (i.kind === "event" ? " ev" : "") + (dragging ? " dragging" : "")}
                      style={{ borderLeft: `4px solid ${colorOf(i.categoryId)}` }}
                      onPointerDown={(e) => dnd.pressDown(e, { id: i.id, day: d.date, label: `${i.startTime} · ${i.title}`, color: colorOf(i.categoryId) }, e.pointerType === "mouse" ? "move" : "long-press")}
                      onPointerMove={dnd.pressMove}
                      onPointerUp={dnd.cancelPress}
                      onClick={() => !dnd.justDropped() && onPick(d.date)}>
                      <span className="t">{i.startTime}</span>
                      <b>{i.kind === "event" && <span className="star">★ </span>}{i.title}</b>
                      {i.status === "late" && <span className="chip late" style={{ alignSelf: "flex-start" }}>Atrasado</span>}
                    </button>
                  </Fragment>
                );
              })}
              {showLineAt(drag, d.date, k) && <div className="dropline" />}
            </div>
          );
        })}
      </div>
    </>
  );
}
