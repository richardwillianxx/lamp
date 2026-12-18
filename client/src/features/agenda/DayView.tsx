import { Fragment, useRef, useState, type PointerEvent } from "react";
import type { AgendaDay, AgendaItem, Status } from "../../entities/types";
import { minutesOf, nowMinutes, today } from "../../shared/lib/dates";
import { VERSE, VERSE_REF } from "../../shared/ui/Lantern";
import { showLineAt } from "../../shared/dnd/DragGhost";
import type { DragDrop } from "../../shared/dnd/useDragDrop";

interface Props {
  day: AgendaDay | undefined;
  colorOf: (categoryId: number | null) => string;
  dnd: DragDrop;
  onStatus: (item: AgendaItem, status: Status) => void;
  onOpen: (item: AgendaItem) => void;
}

/** A atividade de "agora": a última que já começou hoje, até a próxima começar. */
function currentId(day: AgendaDay) {
  if (day.date !== today()) return null;
  const now = nowMinutes();
  let id: number | null = null;
  for (const it of day.items) if (minutesOf(it.startTime) <= now) id = it.id;
  const last = day.items.find((i) => i.id === id);
  if (last?.endTime && minutesOf(last.endTime) <= now) return null;
  return id;
}

export function DayView({ day, colorOf, dnd, onStatus, onOpen }: Props) {
  if (!day) return <div className="empty">Carregando…</div>;
  const verse = <div className="verse">{VERSE}<br />— {VERSE_REF}</div>;
  if (!day.items.length) return (
    <>
      <div className="empty">Nada marcado para este dia.<br />Toque no <b className="link">＋</b> para criar uma atividade.</div>
      {verse}
    </>
  );
  const now = currentId(day);
  const dragId = dnd.drag?.item.id;
  let k = 0; // posição entre os itens que não estão sendo arrastados
  return (
    <>
      <div className="tlwrap" data-drop-day={day.date} data-drop-list>
        <div className="vline" />
        {day.items.map((it) => {
          const line = it.id !== dragId && showLineAt(dnd.drag, day.date, k++);
          return (
            <Fragment key={it.id}>
              {line && <div className="dropline" />}
              <Row item={it} day={day.date} isNow={it.id === now} color={colorOf(it.categoryId)} dnd={dnd} dragging={it.id === dragId} onStatus={onStatus} onOpen={onOpen} />
            </Fragment>
          );
        })}
        {showLineAt(dnd.drag, day.date, k) && <div className="dropline" />}
      </div>
      <div className="swipetip">Deslize → feito · ← atrasado · segure e arraste para mover</div>
      {verse}
    </>
  );
}

const LIMIT = 70;

interface RowProps extends Pick<Props, "dnd" | "onStatus" | "onOpen"> {
  item: AgendaItem;
  day: string;
  isNow: boolean;
  color: string;
  dragging: boolean;
}

function Row({ item, day, isNow, color, dnd, dragging, onStatus, onOpen }: RowProps) {
  const [dx, setDx] = useState(0);
  const start = useRef<{ x: number; y: number; swiping: boolean } | null>(null);

  function down(e: PointerEvent) {
    start.current = { x: e.clientX, y: e.clientY, swiping: false };
    dnd.pressDown(e, { id: item.id, day, label: `${item.startTime} · ${item.title}`, color }, "long-press");
  }
  function move(e: PointerEvent) {
    const s = start.current;
    if (!s || dnd.isDragging()) return;
    dnd.pressMove(e);
    const x = e.clientX - s.x;
    if (!s.swiping && Math.abs(x) > 8 && Math.abs(x) > Math.abs(e.clientY - s.y)) {
      s.swiping = true;
      dnd.cancelPress();
      (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    }
    if (s.swiping) setDx(Math.max(-110, Math.min(110, x)));
  }
  function up() {
    const s = start.current;
    start.current = null;
    dnd.cancelPress();
    if (!s || dnd.isDragging() || dnd.justDropped()) return setDx(0);
    if (!s.swiping) return onOpen(item);
    if (dx > LIMIT) onStatus(item, item.status === "done" ? null : "done");
    else if (dx < -LIMIT) onStatus(item, item.status === "late" ? null : "late");
    setDx(0);
  }
  function cancel() {
    start.current = null;
    dnd.cancelPress();
    setDx(0);
  }

  const cls = ["tc", isNow && "now", item.status === "done" && "done", item.kind === "event" && "ev"].filter(Boolean).join(" ");
  return (
    <div className={"tl" + (dragging ? " dragging" : "")} data-drag-id={item.id}>
      <span className={"tt" + (isNow ? " a" : "")}>{item.startTime}</span>
      <span className={"dot" + (isNow ? " now" : "")} style={{ background: isNow ? "var(--accent)" : color }} />
      <div className="swipe">
        {dx > 0 && <div className="hint r">{item.status === "done" ? "↺ Desmarcar" : "✔ Feito"}</div>}
        {dx < 0 && <div className="hint l">{item.status === "late" ? "Desmarcar ↺" : "Atrasado ⏰"}</div>}
        <button
          className={cls}
          style={{ transform: `translateX(${dx}px)`, transition: start.current ? "none" : "transform .2s" }}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel}
          onContextMenu={(e) => e.preventDefault()}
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
