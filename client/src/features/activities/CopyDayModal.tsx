import { useEffect, useState } from "react";
import { Button, Chip, Group, Radio, Stack, Text } from "@mantine/core";
import { WEEKDAY_NAME, WEEKDAY_SHORT } from "../../shared/lib/dates";
import { ResponsiveSheet } from "../../shared/ui/ResponsiveSheet";
import { notifyError, notifyOk } from "../../shared/ui/notify";
import { activitiesApi } from "./activitiesApi";

export function CopyDayModal({ from, onClose, onDone }: { from: number | null; onClose: () => void; onDone: () => void }) {
  const [to, setTo] = useState<string[]>([]);
  const [mode, setMode] = useState<"replace" | "merge">("replace");
  useEffect(() => { setTo([]); }, [from]);

  async function copy() {
    if (from === null) return;
    try {
      const r = await activitiesApi.copyDay(from, to.map(Number), mode);
      notifyOk(`${r.copied} atividades copiadas`);
      onDone();
    } catch (e) { notifyError((e as Error).message); }
  }

  return (
    <ResponsiveSheet opened={from !== null} onClose={onClose} title={from !== null ? `Copiar ${WEEKDAY_NAME[from].toLowerCase()}` : ""}>
      <Stack>
        <Text size="sm" c="dimmed">Para quais dias? Vale para todas as semanas.</Text>
        <Chip.Group multiple value={to} onChange={setTo}>
          <Group gap={6} justify="space-between" wrap="nowrap">
            {WEEKDAY_SHORT.map((w, i) => <Chip key={i} value={String(i)} disabled={i === from} radius="md" styles={{ label: { paddingInline: 0, width: 40, justifyContent: "center" }, iconWrapper: { display: "none" } }}>{w}</Chip>)}
          </Group>
        </Chip.Group>
        <Radio.Group value={mode} onChange={(v) => setMode(v as typeof mode)}>
          <Stack gap="xs">
            <Radio value="replace" label="Substituir o que já tem nesses dias" />
            <Radio value="merge" label="Juntar com o que já tem" />
          </Stack>
        </Radio.Group>
        <Group grow>
          <Button variant="default" onClick={onClose}>Cancelar</Button>
          <Button disabled={!to.length} onClick={copy}>Copiar</Button>
        </Group>
      </Stack>
    </ResponsiveSheet>
  );
}
