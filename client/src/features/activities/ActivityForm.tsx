import { useEffect, useState, type FormEvent } from "react";
import { Button, Chip, Group, ScrollArea, SegmentedControl, SimpleGrid, Stack, Text, TextInput, UnstyledButton } from "@mantine/core";
import { DatePickerInput, TimeInput } from "@mantine/dates";
import { IconCalendar, IconClock, IconCopy, IconPlus, IconRepeat, IconStar, IconTrash } from "@tabler/icons-react";
import { motion } from "motion/react";
import type { Activity, Category } from "../../entities/types";
import { WEEKDAY_SHORT, weekdayOf } from "../../shared/lib/dates";
import { CategoryIcon } from "../../shared/ui/icons";
import { ResponsiveSheet } from "../../shared/ui/ResponsiveSheet";
import { confirmAction } from "../../shared/ui/confirm";
import { notifyError, notifyOk } from "../../shared/ui/notify";
import { CategoryEditor } from "../categories/CategoryEditor";
import { activitiesApi, type ActivityInput } from "./activitiesApi";

interface Props {
  opened: boolean;
  activity: Activity | null; // null = nova
  date: string;
  categories: Category[];
  onClose: () => void;
  onSaved: () => void;
  onCategoriesChanged: () => void;
}

const PRESETS: { label: string; days: number[] }[] = [
  { label: "Dias úteis", days: [0, 1, 2, 3, 4] },
  { label: "Todo dia", days: [0, 1, 2, 3, 4, 5, 6] },
  { label: "Fim de semana", days: [5, 6] },
];

export function ActivityForm({ opened, activity, date, categories, onClose, onSaved, onCategoriesChanged }: Props) {
  const [kind, setKind] = useState<"routine" | "event">("routine");
  const [title, setTitle] = useState("");
  const [startTime, setStart] = useState("08:00");
  const [endTime, setEnd] = useState("");
  const [categoryId, setCat] = useState<number | null>(null);
  const [weekdays, setWeekdays] = useState<string[]>([]);
  const [eventDate, setEventDate] = useState<string | null>(date);
  const [busy, setBusy] = useState(false);
  const [newCat, setNewCat] = useState(false);

  useEffect(() => {
    if (!opened) return;
    setKind(activity?.kind ?? "routine");
    setTitle(activity?.title ?? "");
    setStart(activity?.startTime ?? "08:00");
    setEnd(activity?.endTime ?? "");
    setCat(activity?.categoryId ?? categories[0]?.id ?? null);
    setWeekdays((activity?.weekdays.length ? activity.weekdays : [weekdayOf(date)]).map(String));
    setEventDate(activity?.eventDate ?? date);
  }, [opened, activity, date, categories]);

  const data = (): ActivityInput => ({
    title, startTime, endTime: endTime || null, categoryId, kind,
    weekdays: kind === "routine" ? weekdays.map(Number) : [], eventDate: kind === "event" ? eventDate : null,
  });

  async function save(e?: FormEvent) {
    e?.preventDefault();
    setBusy(true);
    try {
      if (activity) await activitiesApi.update(activity.id, data());
      else await activitiesApi.create(data());
      notifyOk(activity ? "Atividade atualizada" : "Atividade criada");
      onSaved();
    } catch (err) {
      notifyError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function duplicate() {
    try {
      await activitiesApi.create({ ...data(), title: `${title} (cópia)` });
      notifyOk("Atividade duplicada");
      onSaved();
    } catch (err) { notifyError((err as Error).message); }
  }

  function remove() {
    if (!activity) return;
    confirmAction({
      title: `Apagar "${activity.title}"?`,
      message: activity.kind === "routine" ? "Ela sai de todos os dias em que se repete." : "O evento será apagado.",
      confirm: "Apagar", danger: true,
      onConfirm: async () => { await activitiesApi.remove(activity.id); notifyOk("Atividade apagada"); onSaved(); },
    });
  }

  return (
    <>
      <ResponsiveSheet opened={opened && !newCat} onClose={onClose} title={activity ? "Editar atividade" : "Nova atividade"}>
        <form onSubmit={save}>
          <Stack gap="md">
            <SegmentedControl fullWidth value={kind} onChange={(v) => setKind(v as typeof kind)} data={[
              { value: "routine", label: <Group gap={6} justify="center"><IconRepeat size={16} />Rotina</Group> },
              { value: "event", label: <Group gap={6} justify="center"><IconStar size={16} />Evento especial</Group> },
            ]} />
            <TextInput label="Nome" placeholder="Ex.: Violino" value={title} onChange={(e) => setTitle(e.currentTarget.value)} required data-autofocus={!activity || undefined} />
            <SimpleGrid cols={2}>
              <TimeInput label="Início" leftSection={<IconClock size={16} />} value={startTime} onChange={(e) => setStart(e.currentTarget.value)} required />
              <TimeInput label="Fim (opcional)" leftSection={<IconClock size={16} />} value={endTime} onChange={(e) => setEnd(e.currentTarget.value)} />
            </SimpleGrid>

            <div>
              <Text size="sm" fw={600} mb={6}>Categoria</Text>
              <ScrollArea type="never">
                <Group gap={8} wrap="nowrap" pb={4}>
                  {categories.map((c) => {
                    const on = c.id === categoryId;
                    return (
                      <motion.div key={c.id} whileTap={{ scale: 0.93 }}>
                        <UnstyledButton onClick={() => setCat(c.id)} px={12} py={8}
                          style={{ borderRadius: 999, whiteSpace: "nowrap", border: `1.5px solid ${on ? c.color : "var(--lp-line)"}`, background: on ? c.color + "22" : "var(--lp-surface)", color: on ? c.color : undefined, transition: "all .2s" }}>
                          <Group gap={6} wrap="nowrap"><CategoryIcon icon={c.icon} size={16} /><Text size="sm" fw={700} c={on ? undefined : "dimmed"}>{c.name}</Text></Group>
                        </UnstyledButton>
                      </motion.div>
                    );
                  })}
                  <UnstyledButton onClick={() => setNewCat(true)} px={12} py={8} style={{ borderRadius: 999, border: "1.5px dashed var(--lp-line)", whiteSpace: "nowrap" }}>
                    <Group gap={6} wrap="nowrap"><IconPlus size={16} /><Text size="sm" fw={700}>Nova</Text></Group>
                  </UnstyledButton>
                </Group>
              </ScrollArea>
            </div>

            {kind === "routine" ? (
              <div>
                <Text size="sm" fw={600} mb={6}>Repete</Text>
                <Chip.Group multiple value={weekdays} onChange={setWeekdays}>
                  <Group gap={6} justify="space-between" wrap="nowrap">
                    {WEEKDAY_SHORT.map((w, i) => <Chip key={i} value={String(i)} size="md" radius="md" icon={<></>} styles={{ label: { paddingInline: 0, width: 40, justifyContent: "center" }, iconWrapper: { display: "none" } }}>{w}</Chip>)}
                  </Group>
                </Chip.Group>
                <Group gap={6} mt={8}>
                  {PRESETS.map((p) => <Button key={p.label} size="compact-sm" variant="light" color="gray" onClick={() => setWeekdays(p.days.map(String))}>{p.label}</Button>)}
                </Group>
              </div>
            ) : (
              <DatePickerInput label="Data" leftSection={<IconCalendar size={16} />} value={eventDate} onChange={setEventDate} valueFormat="DD/MM/YYYY" required />
            )}

            <Button type="submit" size="md" loading={busy} mt={4}>Salvar</Button>
            {activity && (
              <Group grow>
                <Button variant="default" leftSection={<IconCopy size={16} />} onClick={duplicate}>Duplicar</Button>
                <Button variant="light" color="red" leftSection={<IconTrash size={16} />} onClick={remove}>Apagar</Button>
              </Group>
            )}
          </Stack>
        </form>
      </ResponsiveSheet>
      <CategoryEditor opened={newCat} category={null} onClose={() => setNewCat(false)}
        onSaved={(c) => { setNewCat(false); onCategoriesChanged(); if (c) setCat(c.id); }} />
    </>
  );
}
