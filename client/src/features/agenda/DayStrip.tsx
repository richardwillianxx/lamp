import type { AgendaDay } from "../../entities/types";
import { WEEKDAY_SHORT, fromDay, today } from "../../shared/lib/dates";
import { dropClass } from "../../shared/dnd/DragGhost";
import type { DragState } from "../../shared/dnd/useDragDrop";

/** Faixa com os 7 dias da semana. Também recebe atividades arrastadas (mover de dia). */
export function DayStrip({ week, selected, drag, onPick }: { week: AgendaDay[]; selected: string; drag: DragState | null; onPick: (d: string) => void }) {
  return (
    <div className="days">
      {week.map((d, i) => (
        <button key={d.date} data-drop-day={d.date}
          className={"d" + (d.date === selected ? " on" : "") + (d.date === today() ? " today" : "") + dropClass(drag, d.date)}
          onClick={() => onPick(d.date)}>
          <small>{WEEKDAY_SHORT[i]}</small><b>{fromDay(d.date).getDate()}</b>
        </button>
      ))}
    </div>
  );
}
