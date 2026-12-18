import { useRef, useState, type PointerEvent } from "react";
import type { AgendaDay, AgendaItem, Category, Status } from "../types";
import { minutesOf, nowMinutes, today } from "../dates";
import { VERSE, VERSE_REF } from "../components/Lantern";

interface Props {
  day: AgendaDay | undefined;
  categories: Map<number, Category>;
  onStatus: (item: AgendaItem, status: Status) => void;
  onOpen: (item: AgendaItem) => void;
}

// Descobre qual atividade é "agora": a última que já começou hoje, até a próxima começar.
function currentId(day: AgendaDay) {
  if (day.date !== today()) return null;
  const now = nowMinutes();
  let id: number | null = null;
  for (const it of day.items) if (minutesOf(it.startTime) <= now) id = it.id;
  const last = day.items.find((i) => i.id === id);
  if (last?.endTime && minutesOf(last.endTime) <= now) return null;
  return id;
}

export function DayView({ day, categories, onStatus, onOpen }: Props) {
  if (!day) return <div className="empty">Carregando…</div>;
  if (!day.items.length) return (
    <>
      <div className="empty">Nada marcado para este dia.<br />Toque no <b className="link">＋</b> para criar uma atividade.</div>
      <div className="verse">{VERSE}<br />— {VERSE_REF}</div>
    </>
  );
  const now = currentId(day);
  return (
    <>
      <div className="tlwrap">
        <div className="vline" />
        {day.items.map((it) => (
          <Row key={it.id} item={it} isNow={it.id === now} color={categories.get(it.categoryId ?? -1)?.color ?? "#9AA3B5"} onStatus={onStatus} onOpen={onOpen} />
        ))}
      </div>
      <div className="swipetip">Deslize → feito · ← atrasado · toque para editar</div>
      <div className="verse">{VERSE}<br />— {VERSE_REF}</div>
    </>
  );
}

const LIMIT = 70;

function Row({ item, isNow, color, onStatus, onOpen }: { item: AgendaItem; isNow: boolean; color: string } & Pick<Props, "onStatus" | "onOpen">) {
  const [dx, setDx] = useState(0);
  const start = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  function down(e: PointerEvent) {
    start.current = { x: e.clientX, y: e.clientY, moved: false };
  }
  function move(e: PointerEvent) {
    const s = start.current;
    if (!s) return;
    const x = e.clientX - s.x;
    if (!s.moved && Math.abs(x) > 8 && Math.abs(x) > Math.abs(e.clientY - s.y)) {
      s.moved = true;
      (e.target as Element).setPointerCapture?.(e.pointerId);
    }
    if (s.moved) setDx(Math.max(-110, Math.min(110, x)));
  }
  function up() {
    const s = start.current;
    start.current = null;
    if (!s) return;
    if (!s.moved) return onOpen(item);
    if (dx > LIMIT) onStatus(item, item.status === "done" ? null : "done");
    else if (dx < -LIMIT) onStatus(item, item.status === "late" ? null : "late");
    setDx(0);
  }

  const cls = ["tc", isNow && "now", item.status === "done" && "done", item.kind === "event" && "ev"].filter(Boolean).join(" ");
  return (
    <div className="tl">
      <span className={"tt" + (isNow ? " a" : "")}>{item.startTime}</span>
      <span className={"dot" + (isNow ? " now" : "")} style={{ background: isNow ? "var(--accent)" : color }} />
      <div className="swipe">
        {dx > 0 && <div className="hint r">{item.status === "done" ? "↺ Desmarcar" : "✔ Feito"}</div>}
        {dx < 0 && <div className="hint l">{item.status === "late" ? "Desmarcar ↺" : "Atrasado ⏰"}</div>}
        <button
          className={cls}
          style={{ transform: `translateX(${dx}px)`, transition: start.current ? "none" : "transform .2s" }}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { start.current = null; setDx(0); }}
        >
          <span className="ti">{item.kind === "event" && <span className="star">★ </span>}{item.title}</span>
          {item.status === "done" && <span className="chip ok">Feito</span>}
          {item.status === "late" && <span className="chip late">Atrasado</span>}
          {isNow && <span className="nowt">agora</span>}
        </button>
      </div>
    </div>
  );
}
