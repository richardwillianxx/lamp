import { useEffect, useState } from "react";
import { ActionIcon, Avatar, Box, Button, Group, Paper, RingProgress, SimpleGrid, Stack, Text, TextInput, ThemeIcon, Title, UnstyledButton } from "@mantine/core";
import { IconCheck, IconChevronRight, IconClockExclamation, IconDeviceDesktop, IconDevices, IconFlame, IconLock, IconLogout, IconMoon, IconPencil, IconSun, IconX } from "@tabler/icons-react";
import { motion } from "motion/react";
import type { AgendaDay, Theme, User } from "../../entities/types";
import { MONTHS, addDays, fromDay, startOfWeek, today } from "../../shared/lib/dates";
import { CountUp } from "../../shared/ui/CountUp";
import { Lantern, VERSE, VERSE_REF } from "../../shared/ui/Lantern";
import { confirmAction } from "../../shared/ui/confirm";
import { notifyError, notifyOk } from "../../shared/ui/notify";
import { activitiesApi } from "../activities/activitiesApi";
import { PinModal } from "./PinModal";

interface Props {
  user: User;
  onProfile: (p: { name?: string; theme?: Theme }) => Promise<void>;
  onLogout: () => void;
  onLogoutEverywhere: () => void;
}

const THEMES: { value: Theme; label: string; icon: typeof IconSun; prev: [string, string, string] }[] = [
  { value: "light", label: "Claro", icon: IconSun, prev: ["#F7F5F0", "#ffffff", "#ffc229"] },
  { value: "dark", label: "Escuro", icon: IconMoon, prev: ["#0D142C", "#1A2342", "#ffc229"] },
  { value: "system", label: "Automático", icon: IconDeviceDesktop, prev: ["#F7F5F0", "#1A2342", "#ffc229"] },
];

const fade = (i: number) => ({ initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.08 * i, type: "spring" as const, stiffness: 200, damping: 22 } });

function useWeekStats() {
  const [week, setWeek] = useState<AgendaDay[]>([]);
  const [late, setLate] = useState(0);
  useEffect(() => {
    const from = startOfWeek(today());
    activitiesApi.agenda(from, addDays(from, 6)).then((r) => setWeek(r.days)).catch(() => {});
    activitiesApi.late().then((r) => setLate(r.late.length)).catch(() => {});
  }, []);
  const day = week.find((d) => d.date === today());
  const count = (ds: AgendaDay[]) => ({ done: ds.flatMap((d) => d.items).filter((i) => i.status === "done").length, total: ds.flatMap((d) => d.items).length });
  const t = count(day ? [day] : []);
  const w = count(week.filter((d) => d.date <= today()));
  // sequência: dias seguidos (até ontem) com tudo feito
  let streak = 0;
  for (const d of [...week].reverse()) {
    if (d.date >= today() || !d.items.length) continue;
    if (d.items.every((i) => i.status === "done")) streak++; else break;
  }
  return { today: t, week: w, late, streak };
}

export function ProfilePage({ user, onProfile, onLogout, onLogoutEverywhere }: Props) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user.name);
  const [pinOpen, setPinOpen] = useState(false);
  const stats = useWeekStats();
  const since = user.createdAt ? fromDay(user.createdAt.slice(0, 10)) : null;
  const pct = (x: { done: number; total: number }) => (x.total ? Math.round((x.done / x.total) * 100) : 0);
  const initials = user.name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("");

  async function saveName() {
    try { await onProfile({ name }); setEditing(false); notifyOk("Nome atualizado"); } catch (e) { notifyError((e as Error).message); }
  }

  return (
    <Stack gap="lg" maw={760} mx="auto">
      {/* cabeçalho */}
      <motion.div {...fade(0)}>
        <Paper withBorder radius={24} style={{ overflow: "hidden" }}>
          <div className="profile-banner" />
          <Box px={{ base: "md", sm: "xl" }} pb="lg" mt={-48} pos="relative">
            <Group align="flex-end" justify="space-between" wrap="wrap" gap="md">
              <Group align="flex-end" gap="md" wrap="nowrap">
                <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.2, type: "spring", stiffness: 220 }} whileHover={{ rotate: -4, scale: 1.04 }}>
                  <Avatar size={96} radius={28} color="amber" variant="filled" style={{ border: "4px solid var(--lp-surface)", boxShadow: "0 10px 30px rgba(0,0,0,.18)" }}>
                    <Text fz={34} fw={800} c="#1A2342">{initials}</Text>
                  </Avatar>
                </motion.div>
                <Box pb={4} style={{ minWidth: 0 }}>
                  {editing ? (
                    <Group gap={6} wrap="nowrap">
                      <TextInput value={name} onChange={(e) => setName(e.currentTarget.value)} size="sm" autoFocus onKeyDown={(e) => e.key === "Enter" && saveName()} />
                      <ActionIcon variant="filled" color="teal" onClick={saveName} aria-label="Salvar"><IconCheck size={16} /></ActionIcon>
                      <ActionIcon variant="default" onClick={() => { setEditing(false); setName(user.name); }} aria-label="Cancelar"><IconX size={16} /></ActionIcon>
                    </Group>
                  ) : (
                    <Group gap={6} wrap="nowrap">
                      <Title order={2} fz={{ base: 22, sm: 26 }} lineClamp={1}>{user.name}</Title>
                      <ActionIcon variant="subtle" color="gray" onClick={() => setEditing(true)} aria-label="Editar nome"><IconPencil size={16} /></ActionIcon>
                    </Group>
                  )}
                  <Text c="dimmed" size="sm" truncate>{user.email}</Text>
                </Box>
              </Group>
              {since && <Text size="xs" c="dimmed" fw={600}>Membro desde {MONTHS[since.getMonth()]} de {since.getFullYear()}</Text>}
            </Group>
          </Box>
        </Paper>
      </motion.div>

      {/* números */}
      <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="sm">
        {[
          { label: "Hoje", value: pct(stats.today), suffix: "%", sub: `${stats.today.done} de ${stats.today.total}`, color: "teal", ring: true },
          { label: "Semana", value: pct(stats.week), suffix: "%", sub: `${stats.week.done} de ${stats.week.total}`, color: "amber", ring: true },
          { label: "Sequência", value: stats.streak, suffix: stats.streak === 1 ? " dia" : " dias", sub: "tudo feito", icon: IconFlame, color: "orange" },
          { label: "Atrasadas", value: stats.late, suffix: "", sub: "para resolver", icon: IconClockExclamation, color: "red" },
        ].map((s, i) => (
          <motion.div key={s.label} {...fade(i + 1)} whileHover={{ y: -4 }}>
            <Paper withBorder p="md" h="100%">
              <Group justify="space-between" wrap="nowrap" align="flex-start">
                <div>
                  <Text size="xs" c="dimmed" fw={800} tt="uppercase">{s.label}</Text>
                  <Text fz={26} fw={800} lh={1.2}><CountUp value={s.value} suffix={s.suffix} /></Text>
                  <Text size="xs" c="dimmed">{s.sub}</Text>
                </div>
                {s.ring ? (
                  <RingProgress size={52} thickness={6} roundCaps sections={[{ value: s.value, color: s.color }]} transitionDuration={900} />
                ) : (
                  s.icon && <ThemeIcon variant="light" color={s.color} size={40} radius="md"><s.icon size={22} /></ThemeIcon>
                )}
              </Group>
            </Paper>
          </motion.div>
        ))}
      </SimpleGrid>

      {/* aparência */}
      <motion.div {...fade(5)}>
        <Paper withBorder p={{ base: "md", sm: "lg" }}>
          <Text fw={800} mb={4}>Aparência</Text>
          <Text size="sm" c="dimmed" mb="md">Escolha como o Lâmpada fica na tela.</Text>
          <SimpleGrid cols={3} spacing="sm">
            {THEMES.map((t) => (
              <motion.button key={t.value} whileTap={{ scale: 0.95 }} className={"theme-card" + (user.theme === t.value ? " on" : "")} onClick={() => onProfile({ theme: t.value })}>
                <div className="theme-prev" style={{ background: t.prev[0] }}><i style={{ background: t.prev[1] }} /><i style={{ background: t.prev[1], flex: 2 }} /><i style={{ background: t.prev[2], flex: 0.4 }} /></div>
                <Group gap={6} justify="center"><t.icon size={16} /><Text size="sm" fw={700}>{t.label}</Text></Group>
              </motion.button>
            ))}
          </SimpleGrid>
        </Paper>
      </motion.div>

      {/* segurança */}
      <motion.div {...fade(6)}>
        <Paper withBorder p={{ base: "md", sm: "lg" }}>
          <Text fw={800} mb="sm">Segurança</Text>
          <Stack gap={4}>
            {[
              { icon: IconLock, label: "Trocar PIN", sub: "Seu código de 6 números", onClick: () => setPinOpen(true) },
              {
                icon: IconDevices, label: "Sair de todos os aparelhos", sub: "Celular, computador e outros",
                onClick: () => confirmAction({ title: "Sair de todos os aparelhos?", message: "Você vai precisar entrar de novo em todos eles, inclusive neste.", confirm: "Sair de todos", danger: true, onConfirm: onLogoutEverywhere }),
              },
            ].map((r) => (
              <UnstyledButton key={r.label} onClick={r.onClick} p="sm" style={{ borderRadius: 14 }} className="row-hover">
                <Group wrap="nowrap">
                  <ThemeIcon variant="light" size={40} radius="md"><r.icon size={20} /></ThemeIcon>
                  <div style={{ flex: 1 }}><Text fw={700} size="sm">{r.label}</Text><Text size="xs" c="dimmed">{r.sub}</Text></div>
                  <IconChevronRight size={18} color="var(--mantine-color-dimmed)" />
                </Group>
              </UnstyledButton>
            ))}
          </Stack>
        </Paper>
      </motion.div>

      <motion.div {...fade(7)}>
        <Button fullWidth size="md" variant="light" color="red" leftSection={<IconLogout size={18} />}
          onClick={() => confirmAction({ title: "Sair da conta?", message: "Você pode entrar de novo com seu e-mail e PIN.", confirm: "Sair", danger: true, onConfirm: onLogout })}>
          Sair da conta
        </Button>
      </motion.div>

      <Stack align="center" gap={4} py="md">
        <Lantern size={30} />
        <Text className="verse" maw={360}>{VERSE}<br />— {VERSE_REF}</Text>
      </Stack>
    </Stack>
  );
}
