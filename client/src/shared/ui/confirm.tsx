import { Text } from "@mantine/core";
import { modals } from "@mantine/modals";

/** Janela de confirmação do próprio app (nada de alert/confirm do navegador). */
export function confirmAction(opts: { title: string; message: string; confirm: string; danger?: boolean; onConfirm: () => void }) {
  modals.openConfirmModal({
    title: <Text fw={800} size="lg">{opts.title}</Text>,
    children: <Text size="sm" c="dimmed">{opts.message}</Text>,
    labels: { confirm: opts.confirm, cancel: "Cancelar" },
    confirmProps: { color: opts.danger ? "red" : undefined, radius: "xl" },
    cancelProps: { variant: "default", radius: "xl" },
    onConfirm: opts.onConfirm,
  });
}
