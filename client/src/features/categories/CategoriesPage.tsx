import { useState } from "react";
import { Button, Group, Paper, SimpleGrid, Text, ThemeIcon, Title } from "@mantine/core";
import { IconChevronRight, IconPlus } from "@tabler/icons-react";
import { motion } from "motion/react";
import type { Category } from "../../entities/types";
import { CategoryIcon } from "../../shared/ui/icons";
import { CategoryEditor } from "./CategoryEditor";

export function CategoriesPage({ categories, onChanged }: { categories: Category[]; onChanged: () => void }) {
  const [editing, setEditing] = useState<Category | null>(null);
  const [opened, setOpened] = useState(false);
  const open = (c: Category | null) => { setEditing(c); setOpened(true); };

  return (
    <>
      <Group justify="space-between" mb="lg">
        <div>
          <Title order={2}>Categorias</Title>
          <Text c="dimmed" size="sm">Organize suas atividades por cor e ícone.</Text>
        </div>
        <Button leftSection={<IconPlus size={18} />} onClick={() => open(null)}>Nova</Button>
      </Group>
      <SimpleGrid cols={{ base: 1, xs: 2, md: 3 }} spacing="sm">
        {categories.map((c, i) => (
          <motion.div key={c.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} whileHover={{ y: -3 }}>
            <Paper withBorder p="md" style={{ cursor: "pointer" }} onClick={() => open(c)}>
              <Group wrap="nowrap">
                <ThemeIcon size={46} radius={14} style={{ background: c.color }}><CategoryIcon icon={c.icon} size={24} /></ThemeIcon>
                <Text fw={700} style={{ flex: 1 }}>{c.name}</Text>
                <IconChevronRight size={18} color="var(--mantine-color-dimmed)" />
              </Group>
            </Paper>
          </motion.div>
        ))}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: categories.length * 0.04 }} whileHover={{ y: -3 }}>
          <Paper p="md" style={{ cursor: "pointer", border: "2px dashed var(--lp-line)", background: "transparent" }} onClick={() => open(null)}>
            <Group wrap="nowrap">
              <ThemeIcon size={46} radius={14} variant="light"><IconPlus size={24} /></ThemeIcon>
              <Text fw={700} c="dimmed">Criar categoria</Text>
            </Group>
          </Paper>
        </motion.div>
      </SimpleGrid>
      <CategoryEditor opened={opened} category={editing} onClose={() => setOpened(false)} onSaved={() => { setOpened(false); onChanged(); }} />
    </>
  );
}
