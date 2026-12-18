import type { ReactNode } from "react";
import { Drawer, Modal, Text } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";

/** Janela que vira "gaveta de baixo" no celular e modal centralizado no computador. */
export function ResponsiveSheet({ opened, onClose, title, children, size = "md" }: { opened: boolean; onClose: () => void; title: ReactNode; children: ReactNode; size?: string }) {
  const desktop = useMediaQuery("(min-width: 62em)");
  const t = typeof title === "string" ? <Text fw={800} size="lg">{title}</Text> : title;
  if (desktop) return <Modal opened={opened} onClose={onClose} title={t} size={size}>{children}</Modal>;
  return (
    <Drawer opened={opened} onClose={onClose} title={t} position="bottom" size="auto" radius="xl"
      styles={{ content: { maxHeight: "92dvh", borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }, body: { paddingBottom: "calc(var(--mantine-spacing-lg) + env(safe-area-inset-bottom))" } }}>
      {children}
    </Drawer>
  );
}
