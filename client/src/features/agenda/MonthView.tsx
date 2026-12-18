import { Group, Paper, Stack, Text, UnstyledButton } from "@mantine/core";
import { IconGripVertical, IconStarFilled } from "@tabler/icons-react";
import { motion } from "motion/react";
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
  if (!days.length) return null;
  const blanks = weekdayOf(days[0].date);
  const events = days.flatMap((d) => d.items.filter((i) => i.kind === "event").map((i) => ({ ...i, date: d.date })));
  return (
    <Stack gap="lg">
      <div>
        <div className="mgrid" style={{ marginBottom: 6 }}>
          {WEEKDAY_SHORT.map((w, i) => <Text key={i} ta="center" size="xs" fw={800} c="dimmed">{w}</Text>)}
        </div>
        <div className="mgrid">
          {Array.from({ length: blanks }, (_, i) => <div key={"b" + i} className="mcell blank" />)}
          {days.map((d, i) => {
            const colors = [...new Set(d.items.map((x) => colorOf(x.categoryId)))].slice(0, 6);
            return (
              <motion.button key={d.date} data-drop-day={d.date} initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.012 }} whileTap={{ scale: 0.94 }}
                className={"mcell" + (d.date === selected ? " sel" : "") + (d.date === today() ? " today" : "") + dropClass(dnd.drag, d.date)}
                onClick={() => onPick(d.date)}>
                <Group justify="space-between" wrap="nowrap" gap={0}>
                  <span className="mnum">{fromDay(d.date).getDate()}</span>
                  {d.items.some((x) => x.kind === "event") && <IconStarFilled size={12} color="var(--mantine-color-amber-6)" />}
                </Group>
                <div className="mdots">{colors.map((c) => <i key={c} style={{ background: c }} />)}</div>
              </motion.button>
            );
          })}
        </div>
      </div>

      <div>
        <Text size="xs" fw={800} c="dimmed" tt="uppercase" mb="xs">Eventos do mês</Text>
        {events.length === 0 && <Text size="sm" c="dimmed">Nenhum evento especial neste mês.</Text>}
        <Stack gap={8}>
          {events.map((e, i) => (
            <motion.div key={e.id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
              <Paper withBorder p="sm" className={dnd.drag?.item.id === e.id ? "dragging" : undefined} style={{ touchAction: "pan-y", userSelect: "none" }}
                onPointerDown={(p) => dnd.pressDown(p, { id: e.id, day: e.date, label: `★ ${e.title}`, color: colorOf(e.categoryId) }, p.pointerType === "mouse" ? "move" : "long-press")}
                onPointerMove={dnd.pressMove} onPointerUp={dnd.cancelPress} onContextMenu={(p) => p.preventDefault()}>
                <UnstyledButton w="100%" onClick={() => !dnd.justDropped() && onPick(e.date)}>
                  <Group gap="sm" wrap="nowrap">
                    <IconGripVertical size={16} color="var(--mantine-color-dimmed)" />
                    <IconStarFilled size={16} color="var(--mantine-color-amber-6)" />
                    <div style={{ flex: 1 }}>
                      <Text fw={700} size="sm">{e.title}</Text>
                      <Text size="xs" c="dimmed">{shortDate(e.date)} · {e.startTime}</Text>
                    </div>
                  </Group>
                </UnstyledButton>
              </Paper>
            </motion.div>
          ))}
        </Stack>
        {events.length > 0 && <Text size="xs" c="dimmed" mt="xs">Arraste um evento para outro dia do calendário.</Text>}
      </div>
    </Stack>
  );
}
