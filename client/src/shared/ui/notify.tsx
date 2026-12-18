import { Button, Group, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconAlertTriangle, IconCheck } from "@tabler/icons-react";

/** Aviso rápido no canto, com "Desfazer" opcional. */
export function notifyOk(message: string, undo?: () => void) {
  const id = `n${Date.now()}`;
  notifications.show({
    id,
    color: "teal",
    icon: <IconCheck size={18} />,
    radius: "lg",
    autoClose: 4000,
    message: (
      <Group justify="space-between" wrap="nowrap" gap="xs">
        <Text size="sm" fw={600}>{message}</Text>
        {undo && <Button size="compact-xs" variant="subtle" onClick={() => { undo(); notifications.hide(id); }}>Desfazer</Button>}
      </Group>
    ),
  });
}

export function notifyError(message: string) {
  notifications.show({ color: "red", icon: <IconAlertTriangle size={18} />, radius: "lg", title: "Ops", message });
}
