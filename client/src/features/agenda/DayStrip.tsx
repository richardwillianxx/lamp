import { motion } from "motion/react";
import type { AgendaDay } from "../../entities/types";
import { WEEKDAY_SHORT, fromDay, today } from "../../shared/lib/dates";
import { dropClass } from "../../shared/dnd/DragGhost";
import type { DragState } from "../../shared/dnd/useDragDrop";

/** Os 7 dias da semana. O destaque desliza até o dia escolhido. Também recebe itens arrastados. */
export function DayStrip({ week, selected, drag, onPick }: { week: AgendaDay[]; selected: string; drag: DragState | null; onPick: (d: string) => void }) {
  return (
    <div className="daystrip">
      {week.map((d, i) => {
        const on = d.date === selected;
        return (
          <motion.button key={d.date} data-drop-day={d.date} whileTap={{ scale: 0.92 }}
            className={"daychip" + (on ? " on" : "") + dropClass(drag, d.date)} onClick={() => onPick(d.date)}>
            {on && <motion.span layoutId="day-sel" className="sel-bg" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
            <small>{WEEKDAY_SHORT[i]}</small>
            <b>{fromDay(d.date).getDate()}</b>
            {d.date === today() ? <span className="today-dot" /> : <span style={{ height: 5 }} />}
          </motion.button>
        );
      })}
    </div>
  );
}
