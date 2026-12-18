import type { Category, LateItem } from "../../entities/types";
import { addDays, shortDate, today } from "../../shared/lib/dates";
import { Sheet } from "../../shared/ui/Sheet";

interface Props {
  items: LateItem[];
  categories: Map<number, Category>;
  onClose: () => void;
  onDone: (i: LateItem) => void;
  onOpenDay: (date: string) => void;
}

function when(day: string) {
  if (day === today()) return "Hoje";
  if (day === addDays(today(), -1)) return "Ontem";
  return shortDate(day);
}

export function LateSheet({ items, categories, onClose, onDone, onOpenDay }: Props) {
  return (
    <Sheet title="Atrasados" onClose={onClose}>
      {items.length === 0 && <div className="empty">Nada atrasado. 🙌</div>}
      {items.map((i) => {
        const c = categories.get(i.categoryId ?? -1);
        return (
          <div className="lr" key={`${i.id}-${i.day}`}>
            <div className="lrh">
              <span className="ic" style={{ background: (c?.color ?? "#9AA3B5") + "30" }}>{c?.icon ?? "•"}</span>
              <div><b>{i.title}</b><div className="muted small">{when(i.day)} · {i.startTime}</div></div>
            </div>
            <div className="acts">
              <button onClick={() => onOpenDay(i.day)}>Ver no dia</button>
              <button className="okb" onClick={() => onDone(i)}>Feito</button>
            </div>
          </div>
        );
      })}
      <div className="muted small c" style={{ marginTop: 10 }}>Quando zerar, o aviso some do topo.</div>
    </Sheet>
  );
}
