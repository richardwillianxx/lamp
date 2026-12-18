import { Button, Drawer, Group, Paper, Stack, Text, ThemeIcon } from "@mantine/core";
import { IconCheck, IconConfetti } from "@tabler/icons-react";
import { AnimatePresence, motion } from "motion/react";
import type { Category, LateItem } from "../../entities/types";
import { addDays, shortDate, today } from "../../shared/lib/dates";
import { CategoryIcon } from "../../shared/ui/icons";

interface Props {
  opened: boolean;
  items: LateItem[];
  categoryOf: (id: number | null) => Category | undefined;
  onClose: () => void;
  onDone: (i: LateItem) => void;
  onOpenDay: (date: string) => void;
}

const when = (day: string) => (day === today() ? "Hoje" : day === addDays(today(), -1) ? "Ontem" : shortDate(day));

export function LateDrawer({ opened, items, categoryOf, onClose, onDone, onOpenDay }: Props) {
  return (
    <Drawer opened={opened} onClose={onClose} position="right" title={<Text fw={800} size="lg">Atrasados</Text>} radius="lg">
      {items.length === 0 && (
        <Stack align="center" py="xl">
          <ThemeIcon size={60} radius="xl" color="teal" variant="light"><IconConfetti size={32} /></ThemeIcon>
          <Text fw={700}>Tudo em dia!</Text>
        </Stack>
      )}
      <Stack gap="sm">
        <AnimatePresence>
          {items.map((i) => {
            const c = categoryOf(i.categoryId);
            return (
              <motion.div key={`${i.id}-${i.day}`} layout initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 60 }}>
                <Paper withBorder p="sm">
                  <Group wrap="nowrap" mb="sm">
                    <ThemeIcon variant="light" color={c?.color ?? "gray"} radius="md" size={38}><CategoryIcon icon={c?.icon} /></ThemeIcon>
                    <div>
                      <Text fw={700} size="sm">{i.title}</Text>
                      <Text size="xs" c="dimmed">{when(i.day)} · {i.startTime}</Text>
                    </div>
                  </Group>
                  <Group grow gap="xs">
                    <Button variant="default" size="xs" onClick={() => onOpenDay(i.day)}>Ver no dia</Button>
                    <Button color="teal" size="xs" leftSection={<IconCheck size={14} />} onClick={() => onDone(i)}>Feito</Button>
                  </Group>
                </Paper>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </Stack>
    </Drawer>
  );
}
