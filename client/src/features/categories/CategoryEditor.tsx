import { useEffect, useState } from "react";
import { Button, ColorInput, Group, SimpleGrid, Stack, Text, TextInput, ThemeIcon } from "@mantine/core";
import { IconTrash } from "@tabler/icons-react";
import { motion } from "motion/react";
import type { Category } from "../../entities/types";
import { CATEGORY_COLORS, CATEGORY_ICONS, CategoryIcon } from "../../shared/ui/icons";
import { ResponsiveSheet } from "../../shared/ui/ResponsiveSheet";
import { confirmAction } from "../../shared/ui/confirm";
import { notifyError, notifyOk } from "../../shared/ui/notify";
import { categoriesApi } from "./categoriesApi";

interface Props {
  opened: boolean;
  category: Category | null; // null = nova
  onClose: () => void;
  onSaved: (c?: Category) => void;
}

/** Criar ou editar categoria: nome, ícone e cor, com prévia ao vivo. */
export function CategoryEditor({ opened, category, onClose, onSaved }: Props) {
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("tag");
  const [color, setColor] = useState(CATEGORY_COLORS[0]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!opened) return;
    setName(category?.name ?? "");
    setIcon(category?.icon && CATEGORY_ICONS[category.icon] ? category.icon : "tag");
    setColor(category?.color ?? CATEGORY_COLORS[Math.floor(Math.random() * 8)]);
  }, [opened, category]);

  async function save() {
    if (!name.trim()) return notifyError("Dê um nome para a categoria");
    setBusy(true);
    try {
      const r = category ? await categoriesApi.update(category.id, { name, icon, color }) : await categoriesApi.create({ name, icon, color });
      notifyOk(category ? "Categoria atualizada" : "Categoria criada");
      onSaved(r.category);
    } catch (e) {
      notifyError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function remove() {
    if (!category) return;
    confirmAction({
      title: `Apagar "${category.name}"?`,
      message: "As atividades dessa categoria continuam existindo, só ficam sem categoria.",
      confirm: "Apagar", danger: true,
      onConfirm: async () => { await categoriesApi.remove(category.id); notifyOk("Categoria apagada"); onSaved(); },
    });
  }

  return (
    <ResponsiveSheet opened={opened} onClose={onClose} title={category ? "Editar categoria" : "Nova categoria"}>
      <Stack>
        <Group justify="center" py="xs">
          <motion.div key={icon + color} initial={{ scale: 0.6, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300 }}>
            <ThemeIcon size={72} radius={22} style={{ background: color }}><CategoryIcon icon={icon} size={38} /></ThemeIcon>
          </motion.div>
        </Group>
        <Text ta="center" fw={800} size="lg" mt={-8}>{name || "Nome da categoria"}</Text>

        <TextInput label="Nome" placeholder="Ex.: Violino, Faculdade, Igreja" value={name} onChange={(e) => setName(e.currentTarget.value)} maxLength={40} data-autofocus />

        <div>
          <Text size="sm" fw={600} mb={6}>Ícone</Text>
          <SimpleGrid cols={{ base: 7, sm: 8 }} spacing={8}>
            {Object.keys(CATEGORY_ICONS).map((k) => (
              <button key={k} type="button" className={"icon-pick" + (k === icon ? " on" : "")} style={k === icon ? { background: color } : undefined} onClick={() => setIcon(k)} aria-label={k}>
                <CategoryIcon icon={k} size={20} />
              </button>
            ))}
          </SimpleGrid>
        </div>

        <div>
          <Text size="sm" fw={600} mb={6}>Cor</Text>
          <Group gap={8} mb="xs">
            {CATEGORY_COLORS.map((c) => (
              <motion.button key={c} type="button" whileHover={{ scale: 1.15 }} whileTap={{ scale: 0.9 }} onClick={() => setColor(c)} aria-label={c}
                style={{ width: 30, height: 30, borderRadius: 10, background: c, border: c === color ? "3px solid var(--mantine-color-text)" : "3px solid transparent", cursor: "pointer" }} />
            ))}
          </Group>
          <ColorInput value={color} onChange={setColor} format="hex" size="sm" placeholder="Outra cor" />
        </div>

        <Group grow mt="sm">
          {category && <Button variant="light" color="red" leftSection={<IconTrash size={16} />} onClick={remove}>Apagar</Button>}
          <Button onClick={save} loading={busy}>Salvar</Button>
        </Group>
      </Stack>
    </ResponsiveSheet>
  );
}
