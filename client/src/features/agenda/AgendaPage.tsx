import { useCallback, useState } from "react";
import { ActionIcon, Box, Button, Group, Paper, SegmentedControl, Text, Title } from "@mantine/core";
import { IconBellRinging, IconCalendarEvent, IconCalendarMonth, IconCalendarWeek, IconChevronLeft, IconChevronRight, IconChevronRight as IconGo, IconPlus } from "@tabler/icons-react";
import { AnimatePresence, motion } from "motion/react";
import type { Activity, AgendaItem, Category, Status } from "../../entities/types";
import { today } from "../../shared/lib/dates";
import { DragGhost } from "../../shared/dnd/DragGhost";
import { useDragDrop, type DragItem, type DropTarget } from "../../shared/dnd/useDragDrop";
import { notifyError, notifyOk } from "../../shared/ui/notify";
import { ActivityForm } from "../activities/ActivityForm";
import { CopyDayModal } from "../activities/CopyDayModal";
import { activitiesApi } from "../activities/activitiesApi";
import { DayStrip } from "./DayStrip";
import { DayView } from "./DayView";
import { LateDrawer } from "./LateDrawer";
import { MonthView } from "./MonthView";
import { WeekView } from "./WeekView";
import { useAgenda } from "./useAgenda";
import { VIEWS, type View, type useCalendarNav } from "./useCalendarNav";

interface Props {
  nav: ReturnType<typeof useCalendarNav>;
  isDesktop: boolean;
  categories: { list: Category[]; colorOf: (id: number | null) => string; categoryOf: (id: number | null) => Category | undefined; reload: () => void };
}

const STATUS_MSG: Record<string, string> = { done: "marcado como feito", late: "marcado como atrasado", null: "desmarcado" };
const VIEW_ICON: Record<View, typeof IconCalendarEvent> = { Dia: IconCalendarEvent, Semana: IconCalendarWeek, Mês: IconCalendarMonth };

export function AgendaPage({ nav, isDesktop, categories }: Props) {
  const agenda = useAgenda(nav.range, notifyError);
  const [form, setForm] = useState<{ activity: Activity | null } | null>(null);
  const [copyFrom, setCopyFrom] = useState<number | null>(null);
  const [lateOpen, setLateOpen] = useState(false);
  const [dir, setDir] = useState(0);

  const onDrop = useCallback((drag: DragItem, target: DropTarget) => {
    const item = agenda.days.find((d) => d.date === drag.day)?.items.find((i) => i.id === drag.id);
    if (!item) return;
    if (target.day === drag.day) {
      if (target.index !== null) agenda.reorder(drag.day, drag.id, target.index);
    } else {
      agenda.move(item, drag.day, target.day);
      notifyOk(`${item.title} movido`, () => agenda.move({ ...item }, target.day, drag.day));
    }
  }, [agenda]);
  const dnd = useDragDrop(onDrop);

  function setStatus(item: AgendaItem, status: Status) {
    const prev = item.status;
    agenda.setStatus(item, nav.date, status);
    notifyOk(`${item.title} ${STATUS_MSG[String(status)]}`, () => agenda.setStatus({ ...item, status }, nav.date, prev));
  }
  const step = (n: number) => { setDir(n); nav.step(n); };

  const week = agenda.days.length === 7 ? agenda.days : [];
  const dayData = agenda.days.find((d) => d.date === nav.date);
  const viewKey = nav.view === "Dia" ? nav.date : `${nav.view}-${nav.range.from}`;

  return (
    <Box pb={120}>
      {/* título e navegação */}
      <Group justify="space-between" mb="md" wrap="nowrap">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={nav.title} initial={{ opacity: 0, y: dir >= 0 ? 10 : -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: dir >= 0 ? -10 : 10 }} transition={{ duration: 0.18 }}>
            <Title order={2} fz={{ base: 22, sm: 28 }}>{nav.title}</Title>
          </motion.div>
        </AnimatePresence>
        <Group gap={6} wrap="nowrap">
          {nav.date !== today() && <Button size="xs" variant="light" onClick={() => { setDir(0); nav.setDate(today()); }}>Hoje</Button>}
          <ActionIcon variant="default" size="lg" radius="xl" onClick={() => step(-1)} aria-label="Anterior"><IconChevronLeft size={18} /></ActionIcon>
          <ActionIcon variant="default" size="lg" radius="xl" onClick={() => step(1)} aria-label="Próximo"><IconChevronRight size={18} /></ActionIcon>
        </Group>
      </Group>

      <SegmentedControl fullWidth mb="md" size="md" value={nav.view} onChange={(v) => nav.setView(v as View)}
        data={VIEWS.map((v) => { const I = VIEW_ICON[v]; return { value: v, label: <Group gap={6} justify="center" wrap="nowrap"><I size={16} />{v}</Group> }; })} />

      {nav.view === "Dia" && <Box mb="md"><DayStrip week={week} selected={nav.date} drag={dnd.drag} onPick={(d) => { setDir(d > nav.date ? 1 : -1); nav.setDate(d); }} /></Box>}

      <AnimatePresence>
        {agenda.late.length > 0 && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
            <Paper p="sm" mb="md" radius="lg" style={{ cursor: "pointer", background: "var(--mantine-color-red-light)", border: "1px solid var(--mantine-color-red-light-hover)" }} onClick={() => setLateOpen(true)}>
              <Group justify="space-between" wrap="nowrap">
                <Group gap="xs" wrap="nowrap">
                  <IconBellRinging size={20} className="ring" color="var(--mantine-color-red-6)" />
                  <Text size="sm" fw={700} c="red.7">{agenda.late.length} {agenda.late.length === 1 ? "atividade atrasada" : "atividades atrasadas"}</Text>
                </Group>
                <Group gap={2}><Text size="sm" fw={800} c="red.7">ver</Text><IconGo size={16} color="var(--mantine-color-red-7)" /></Group>
              </Group>
            </Paper>
          </motion.div>
        )}
      </AnimatePresence>

      {/* conteúdo com transição ao trocar de dia/semana/mês */}
      <AnimatePresence mode="wait" initial={false} custom={dir}>
        <motion.div key={viewKey} custom={dir}
          initial={{ opacity: 0, x: dir * 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -40 }}
          transition={{ duration: 0.22, ease: "easeOut" }}>
          {nav.view === "Dia" && (
            <DayView day={dayData} categoryOf={categories.categoryOf} colorOf={categories.colorOf} dnd={dnd}
              onStatus={setStatus} onOpen={(i) => setForm({ activity: i })} />
          )}
          {nav.view === "Semana" && (
            <WeekView days={agenda.days} colorOf={categories.colorOf} isDesktop={isDesktop} dnd={dnd} onPick={nav.openDay} onCopy={setCopyFrom} />
          )}
          {nav.view === "Mês" && <MonthView days={agenda.days} colorOf={categories.colorOf} selected={nav.date} dnd={dnd} onPick={nav.openDay} />}
        </motion.div>
      </AnimatePresence>

      {/* botão de criar */}
      <motion.div initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.3, type: "spring", stiffness: 260, damping: 18 }}
        style={{ position: "fixed", right: 24, bottom: isDesktop ? 28 : "calc(88px + env(safe-area-inset-bottom))", zIndex: 150 }}>
        <motion.div whileHover={{ scale: 1.08, rotate: 90 }} whileTap={{ scale: 0.9 }}>
          <ActionIcon size={62} radius={22} variant="filled" onClick={() => setForm({ activity: null })} aria-label="Nova atividade"
            style={{ boxShadow: "0 10px 30px rgba(247,177,15,.45)" }}>
            <IconPlus size={30} stroke={2.4} />
          </ActionIcon>
        </motion.div>
      </motion.div>

      <DragGhost drag={dnd.drag} />
      <ActivityForm opened={form !== null} activity={form?.activity ?? null} date={nav.date} categories={categories.list}
        onClose={() => setForm(null)} onSaved={() => { setForm(null); agenda.reload(); }} onCategoriesChanged={categories.reload} />
      <CopyDayModal from={copyFrom} onClose={() => setCopyFrom(null)} onDone={() => { setCopyFrom(null); agenda.reload(); }} />
      <LateDrawer opened={lateOpen} items={agenda.late} categoryOf={categories.categoryOf} onClose={() => setLateOpen(false)}
        onDone={async (i) => { await activitiesApi.setStatus(i.id, i.day, "done"); notifyOk(`${i.title} feito`); agenda.reload(); }}
        onOpenDay={(d) => { setLateOpen(false); nav.openDay(d); }} />
    </Box>
  );
}
