import { Fragment } from "react";
import { Badge, Group, Paper, Progress, Stack, Text, UnstyledButton } from "@mantine/core";
import { IconCopy, IconStarFilled } from "@tabler/icons-react";
import { motion } from "motion/react";
import type { AgendaDay } from "../../entities/types";
import { WEEKDAY_NAME, fromDay, shortDate, today } from "../../shared/lib/dates";
import { dropClass, showLineAt } from "../../shared/dnd/DragGhost";
import type { DragDrop } from "../../shared/dnd/useDragDrop";

interface Props {
  days: AgendaDay[];
  colorOf: (categoryId: number | null) => string;
  isDesktop: boolean;
  dnd: DragDrop;
  onPick: (date: string) => void;
  onCopy: (weekday: number) => void;
}

export function WeekView(props: Props) {
  return props.isDesktop ? <WeekGrid {...props} /> : <WeekList {...props} />;
}

/** Celular: um cartão por dia, com progresso. Soltar um item arrastado num cartão move para aquele dia. */
function WeekList({ days, colorOf, dnd, onPick, onCopy }: Props) {
  return (
    <Stack gap="sm">
      {days.map((d, i) => {
        const done = d.items.filter((x) => x.status === "done").length;
        const total = d.items.length;
        const isToday = d.date === today();
        return (
          <motion.div key={d.date} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
            <Paper withBorder p="md" data-drop-day={d.date} className={dropClass(dnd.drag, d.date).trim()}
              style={{ cursor: "pointer", borderColor: isToday ? "var(--mantine-color-amber-5)" : undefined }} onClick={() => onPick(d.date)}>
              <Group justify="space-between" mb={8}>
                <Group gap={8}>
                  <Text fw={800}>{WEEKDAY_NAME[d.weekday]}</Text>
                  <Text size="sm" c="dimmed">{shortDate(d.date)}</Text>
                  {isToday && <Badge size="sm">hoje</Badge>}
                  {d.items.some((x) => x.kind === "event") && <IconStarFilled size={14} color="var(--mantine-color-amber-6)" />}
                </Group>
                <Text size="sm" fw={700} c="dimmed">{done}/{total}</Text>
              </Group>
              <Progress value={total ? (done / total) * 100 : 0} size="sm" radius="xl" color="teal" mb={10} transitionDuration={600} />
              <Group gap={5}>{d.items.map((x) => <span key={x.id} style={{ width: 9, height: 9, borderRadius: 9, background: colorOf(x.categoryId) }} />)}</Group>
              {total > 0 && (
                <UnstyledButton mt={10} onClick={(e) => { e.stopPropagation(); onCopy(d.weekday); }}>
                  <Group gap={4}><IconCopy size={14} color="var(--mantine-color-amber-6)" /><Text size="xs" fw={700} c="amber.6">Copiar este dia</Text></Group>
                </UnstyledButton>
              )}
            </Paper>
          </motion.div>
        );
      })}
    </Stack>
  );
}

/** Computador: 7 colunas. Arraste cartões entre colunas (muda o dia) ou dentro da coluna (muda a ordem). */
function WeekGrid({ days, colorOf, dnd, onPick, onCopy }: Props) {
  const { drag } = dnd;
  return (
    <div className="wgrid">
      {days.map((d, ci) => {
        let k = 0;
        const isToday = d.date === today();
        return (
          <motion.div key={d.date} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: ci * 0.05 }}
            data-drop-day={d.date} data-drop-list className={"wcol" + (isToday ? " today" : "") + dropClass(drag, d.date)}>
            <Group justify="space-between" mb={10} wrap="nowrap">
              <UnstyledButton onClick={() => onPick(d.date)}>
                <Text size="xs" fw={800} c={isToday ? "amber.6" : "dimmed"} tt="uppercase">{WEEKDAY_NAME[d.weekday].slice(0, 3)}</Text>
                <Text fw={800} fz={22} lh={1.1}>{fromDay(d.date).getDate()}</Text>
              </UnstyledButton>
              {d.items.length > 0 && (
                <UnstyledButton onClick={() => onCopy(d.weekday)} title="Copiar este dia"><IconCopy size={15} color="var(--mantine-color-dimmed)" /></UnstyledButton>
              )}
            </Group>
            {d.items.map((x) => {
              const dragging = drag?.item.id === x.id && drag.item.day === d.date;
              const line = !dragging && showLineAt(drag, d.date, k++);
              const color = colorOf(x.categoryId);
              return (
                <Fragment key={x.id}>
                  {line && <div className="dropline" />}
                  <motion.button layout data-drag-id={x.id} className={"wcard" + (x.status === "done" ? " done" : "") + (dragging ? " dragging" : "")}
                    style={{ borderLeftColor: color }}
                    onPointerDown={(e) => dnd.pressDown(e, { id: x.id, day: d.date, label: `${x.startTime} · ${x.title}`, color }, e.pointerType === "mouse" ? "move" : "long-press")}
                    onPointerMove={dnd.pressMove} onPointerUp={dnd.cancelPress}
                    onClick={() => !dnd.justDropped() && onPick(d.date)}>
                    <Text size="xs" c="dimmed" fw={700}>{x.startTime}</Text>
                    <Text size="sm" fw={700} lh={1.25}>
                      {x.kind === "event" && <IconStarFilled size={11} color="var(--mantine-color-amber-6)" style={{ marginRight: 3 }} />}
                      {x.title}
                    </Text>
                    {x.status === "late" && <Badge size="xs" color="red" variant="light" mt={4}>Atrasado</Badge>}
                  </motion.button>
                </Fragment>
              );
            })}
            {showLineAt(drag, d.date, k) && <div className="dropline" />}
          </motion.div>
        );
      })}
    </div>
  );
}
