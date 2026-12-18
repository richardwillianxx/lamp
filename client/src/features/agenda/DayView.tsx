import { Fragment, useRef, useState, type PointerEvent } from "react";
import { Badge, Box, Stack, Text, ThemeIcon } from "@mantine/core";
import { IconArrowBackUp, IconCheck, IconClockExclamation, IconStarFilled, IconSunHigh } from "@tabler/icons-react";
import { AnimatePresence, motion } from "motion/react";
import type { AgendaDay, AgendaItem, Category, Status } from "../../entities/types";
import { minutesOf, nowMinutes, today } from "../../shared/lib/dates";
import { CategoryIcon } from "../../shared/ui/icons";
import { VERSE, VERSE_REF } from "../../shared/ui/Lantern";
import { showLineAt } from "../../shared/dnd/DragGhost";
import type { DragDrop } from "../../shared/dnd/useDragDrop";

interface Props {
  day: AgendaDay | undefined;
  categoryOf: (id: number | null) => Category | undefined;
  colorOf: (id: number | null) => string;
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

const Verse = () => <Text className="verse" mt="xl" px="lg">{VERSE}<br />— {VERSE_REF}</Text>;

export function DayView({ day, categoryOf, colorOf, dnd, onStatus, onOpen }: Props) {
  if (!day) return null;
  if (!day.items.length) {
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <Stack align="center" gap={6} py={48}>
          <ThemeIcon size={64} radius="xl" variant="light"><IconSunHigh size={34} /></ThemeIcon>
          <Text fw={800} size="lg" mt="sm">Dia livre</Text>
          <Text c="dimmed" size="sm" ta="center">Nada marcado. Toque no <b>+</b> para criar uma atividade.</Text>
        </Stack>
        <Verse />
      </motion.div>
    );
  }
  const now = currentId(day);
  const done = day.items.filter((i) => i.status === "done").length;
  const dragId = dnd.drag?.item.id;
  let k = 0;
  return (
    <>
      <Text size="xs" c="dimmed" fw={700} mb="sm">{done} de {day.items.length} feitas</Text>
      <div className="timeline" data-drop-day={day.date} data-drop-list>
        <AnimatePresence initial={true}>
          {day.items.map((it, i) => {
            const line = it.id !== dragId && showLineAt(dnd.drag, day.date, k++);
            return (
              <Fragment key={it.id}>
                {line && <div className="dropline" />}
                <motion.div layout initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -30 }}
                  transition={{ delay: Math.min(i * 0.035, 0.3), type: "spring", stiffness: 260, damping: 26 }}>
                  <Row item={it} day={day.date} isNow={it.id === now} category={categoryOf(it.categoryId)} color={colorOf(it.categoryId)}
                    dnd={dnd} dragging={it.id === dragId} onStatus={onStatus} onOpen={onOpen} />
                </motion.div>
              </Fragment>
            );
          })}
        </AnimatePresence>
        {showLineAt(dnd.drag, day.date, k) && <div className="dropline" />}
      </div>
      <Text size="xs" c="dimmed" ta="center" mt="md">Deslize → feito · ← atrasado · segure e arraste para mover</Text>
      <Verse />
    </>
  );
}

const LIMIT = 80;

interface RowProps extends Pick<Props, "dnd" | "onStatus" | "onOpen"> {
  item: AgendaItem;
  day: string;
  isNow: boolean;
  category: Category | undefined;
  color: string;
  dragging: boolean;
}

function Row({ item, day, isNow, category, color, dnd, dragging, onStatus, onOpen }: RowProps) {
  const [dx, setDx] = useState(0);
  const [touching, setTouching] = useState(false);
  const start = useRef<{ x: number; y: number; swiping: boolean } | null>(null);

  function down(e: PointerEvent) {
    start.current = { x: e.clientX, y: e.clientY, swiping: false };
    setTouching(true);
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
    if (s.swiping) setDx(Math.max(-130, Math.min(130, x)));
  }
  function up() {
    const s = start.current;
    start.current = null;
    setTouching(false);
    dnd.cancelPress();
    if (!s || dnd.isDragging() || dnd.justDropped()) return setDx(0);
    if (!s.swiping) return onOpen(item);
    if (dx > LIMIT) onStatus(item, item.status === "done" ? null : "done");
    else if (dx < -LIMIT) onStatus(item, item.status === "late" ? null : "late");
    setDx(0);
  }
  function cancel() {
    start.current = null;
    setTouching(false);
    dnd.cancelPress();
    setDx(0);
  }

  const past = Math.abs(dx) > LIMIT;
  return (
    <div className={"tl-row" + (dragging ? " dragging" : "")} data-drag-id={item.id}>
      <span className={"tl-time" + (isNow ? " now" : "")}>{item.startTime}</span>
      <span className={"tl-dot" + (isNow ? " now" : "")} style={{ background: color }} />
      <div className="swipe">
        {dx > 0 && <div className="swipe-hint right">{item.status === "done" ? <><IconArrowBackUp size={16} /> Desmarcar</> : <><IconCheck size={16} /> Feito</>}</div>}
        {dx < 0 && <div className="swipe-hint left">{item.status === "late" ? <>Desmarcar <IconArrowBackUp size={16} /></> : <>Atrasado <IconClockExclamation size={16} /></>}</div>}
        <motion.button
          className={"act-card" + (isNow ? " now" : "") + (item.status === "done" ? " done" : "")}
          animate={{ x: dx, scale: past ? 0.98 : 1 }}
          transition={touching && dx !== 0 ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 32 }}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel}
          onContextMenu={(e) => e.preventDefault()}
        >
          <span className="act-icon" style={{ background: color + "22", color }}><CategoryIcon icon={category?.icon} size={19} /></span>
          <Box style={{ flex: 1, minWidth: 0 }}>
            <Text className="act-title" fw={700} size="sm" truncate>
              {item.kind === "event" && <IconStarFilled size={12} style={{ color: "var(--mantine-color-amber-6)", marginRight: 4 }} />}
              {item.title}
            </Text>
            <Text size="xs" c="dimmed">{item.endTime ? `${item.startTime} – ${item.endTime}` : item.startTime}{category ? ` · ${category.name}` : ""}</Text>
          </Box>
          <AnimatePresence>
            {item.status === "done" && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}><Badge color="teal" variant="light" leftSection={<IconCheck size={12} />}>Feito</Badge></motion.span>}
            {item.status === "late" && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}><Badge color="red" variant="light">Atrasado</Badge></motion.span>}
            {isNow && !item.status && <Badge variant="filled">agora</Badge>}
          </AnimatePresence>
        </motion.button>
      </div>
    </div>
  );
}
