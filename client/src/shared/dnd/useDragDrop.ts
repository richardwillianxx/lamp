import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

/**
 * Arrastar e soltar genérico, por pointer events (mouse, dedo e caneta).
 *
 * Áreas de soltar são marcadas no HTML:
 *   data-drop-day="AAAA-MM-DD"  → pode soltar ali (dia da faixa, coluna, célula do mês)
 *   data-drop-list              → é uma lista ordenável; os itens têm data-drag-id
 * Assim, qualquer tela ganha arrastar só marcando o HTML, sem mudar este código.
 */
export interface DragItem { id: number; day: string; label: string; color: string }
export interface DropTarget { day: string; index: number | null }
export interface DragState {
  item: DragItem;
  x: number;
  y: number;
  width: number;
  offsetX: number;
  offsetY: number;
  target: DropTarget | null;
}
export type StartMode = "long-press" | "move";

const LONG_PRESS_MS = 350;
const MOVE_THRESHOLD = 6;
const EDGE = 60; // distância da borda que faz a tela rolar durante o arrasto

function findTarget(x: number, y: number, dragId: number): DropTarget | null {
  const zone = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-drop-day]");
  if (!zone) return null;
  const day = zone.dataset.dropDay!;
  if (!zone.hasAttribute("data-drop-list")) return { day, index: null };
  const items = [...zone.querySelectorAll<HTMLElement>("[data-drag-id]")].filter((el) => Number(el.dataset.dragId) !== dragId);
  const index = items.filter((el) => {
    const r = el.getBoundingClientRect();
    return r.top + r.height / 2 < y;
  }).length;
  return { day, index };
}

export function useDragDrop(onDrop: (item: DragItem, target: DropTarget) => void) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const press = useRef<{ x: number; y: number; item: DragItem; el: HTMLElement; mode: StartMode; timer?: number } | null>(null);
  const droppedAt = useRef(0);
  const onDropRef = useRef(onDrop);
  onDropRef.current = onDrop;

  const update = (s: DragState | null) => {
    dragRef.current = s;
    setDrag(s);
  };

  const begin = useCallback((item: DragItem, el: HTMLElement, x: number, y: number) => {
    const r = el.getBoundingClientRect();
    update({ item, x, y, width: r.width, offsetX: x - r.left, offsetY: y - r.top, target: findTarget(x, y, item.id) });
    navigator.vibrate?.(12);
  }, []);

  const cancelPress = useCallback(() => {
    if (press.current?.timer) clearTimeout(press.current.timer);
    press.current = null;
  }, []);

  /** Chamar no onPointerDown do item. */
  const pressDown = useCallback((e: ReactPointerEvent, item: DragItem, mode: StartMode) => {
    if (e.button !== 0) return;
    cancelPress();
    const el = e.currentTarget as HTMLElement;
    const p = { x: e.clientX, y: e.clientY, item, el, mode, timer: undefined as number | undefined };
    if (mode === "long-press") p.timer = window.setTimeout(() => { if (press.current === p) { begin(item, el, p.x, p.y); press.current = null; } }, LONG_PRESS_MS);
    press.current = p;
  }, [begin, cancelPress]);

  /** Chamar no onPointerMove do item (antes de o arrasto começar). */
  const pressMove = useCallback((e: ReactPointerEvent) => {
    const p = press.current;
    if (!p) return;
    const dist = Math.hypot(e.clientX - p.x, e.clientY - p.y);
    if (p.mode === "long-press") {
      p.x = e.clientX; p.y = e.clientY;
      if (dist > 8) cancelPress(); // mexeu antes do tempo: é rolagem ou deslize, não arrasto
    } else if (dist > MOVE_THRESHOLD) {
      begin(p.item, p.el, e.clientX, e.clientY);
      press.current = null;
    }
  }, [begin, cancelPress]);

  const active = drag !== null;
  useEffect(() => {
    if (!active) return;
    const move = (e: PointerEvent) => {
      const s = dragRef.current;
      if (!s) return;
      update({ ...s, x: e.clientX, y: e.clientY, target: findTarget(e.clientX, e.clientY, s.item.id) });
      if (e.clientY < EDGE) window.scrollBy(0, -12);
      else if (e.clientY > window.innerHeight - EDGE) window.scrollBy(0, 12);
    };
    const up = () => {
      const s = dragRef.current;
      update(null);
      droppedAt.current = Date.now();
      if (s?.target) onDropRef.current(s.item, s.target);
    };
    const cancel = () => update(null);
    const key = (e: KeyboardEvent) => e.key === "Escape" && cancel();
    const noScroll = (e: TouchEvent) => e.preventDefault(); // no celular, o dedo arrasta em vez de rolar
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", key);
    window.addEventListener("touchmove", noScroll, { passive: false });
    document.body.classList.add("dragging-active");
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("keydown", key);
      window.removeEventListener("touchmove", noScroll);
      document.body.classList.remove("dragging-active");
    };
  }, [active]);

  return {
    drag,
    pressDown,
    pressMove,
    cancelPress,
    /** Se está arrastando agora (para o item ignorar o próprio deslize/clique). */
    isDragging: () => dragRef.current !== null,
    /** Se acabou de soltar (evita abrir o item com o clique que vem logo depois). */
    justDropped: () => Date.now() - droppedAt.current < 350,
  };
}

export type DragDrop = ReturnType<typeof useDragDrop>;
