import { useState } from "react";
import { AppShell, Avatar, Box, Container, Divider, Group, NavLink, Stack, Text, UnstyledButton } from "@mantine/core";
import { DatePicker } from "@mantine/dates";
import { useMediaQuery } from "@mantine/hooks";
import { IconCalendarEvent, IconCategory, IconUserCircle } from "@tabler/icons-react";
import { AnimatePresence, motion } from "motion/react";
import type { Theme, User } from "../entities/types";
import { Lantern } from "../shared/ui/Lantern";
import { AgendaPage } from "../features/agenda/AgendaPage";
import { useCalendarNav } from "../features/agenda/useCalendarNav";
import { CategoriesPage } from "../features/categories/CategoriesPage";
import { useCategories } from "../features/categories/useCategories";
import { ProfilePage } from "../features/profile/ProfilePage";

type Page = "agenda" | "categorias" | "perfil";
const PAGES: { id: Page; label: string; icon: typeof IconCalendarEvent }[] = [
  { id: "agenda", label: "Agenda", icon: IconCalendarEvent },
  { id: "categorias", label: "Categorias", icon: IconCategory },
  { id: "perfil", label: "Perfil", icon: IconUserCircle },
];

interface Props {
  user: User;
  onProfile: (p: { name?: string; theme?: Theme }) => Promise<void>;
  onLogout: () => void;
  onLogoutEverywhere: () => void;
}

/** Estrutura do app: menu lateral no computador, barra inferior no celular, e a página atual no meio. */
export function Shell({ user, onProfile, onLogout, onLogoutEverywhere }: Props) {
  const isDesktop = useMediaQuery("(min-width: 62em)", true) ?? true;
  const [page, setPage] = useState<Page>("agenda");
  const nav = useCalendarNav();
  const categories = useCategories();
  const initials = user.name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("");
  const wide = page === "agenda" && nav.view === "Semana" && isDesktop;

  const Logo = (
    <Group gap={8} wrap="nowrap">
      <Lantern size={30} />
      <Text fw={800} fz={22} lts={-0.4}>lâmpada</Text>
    </Group>
  );

  return (
    <AppShell
      header={{ height: 60, collapsed: isDesktop }}
      navbar={{ width: 290, breakpoint: "md", collapsed: { mobile: true } }}
      footer={{ height: 68, collapsed: isDesktop }}
      padding={{ base: "md", sm: "lg" }}
    >
      {!isDesktop && <AppShell.Header px="md" style={{ backdropFilter: "blur(12px)", background: "color-mix(in srgb, var(--mantine-color-body) 82%, transparent)" }}>
        <Group h="100%" justify="space-between">
          {Logo}
          <UnstyledButton onClick={() => setPage("perfil")}><Avatar radius="xl" color="amber" variant="filled" size={36}><Text fw={800} size="sm" c="#1A2342">{initials}</Text></Avatar></UnstyledButton>
        </Group>
      </AppShell.Header>}

      <AppShell.Navbar p="md">
        <Box px="xs" py="sm">{Logo}</Box>
        <Stack gap={4} mt="md">
          {PAGES.map((p) => (
            <NavLink key={p.id} active={page === p.id} label={<Text fw={700} size="sm">{p.label}</Text>} leftSection={<p.icon size={20} />}
              onClick={() => setPage(p.id)} style={{ borderRadius: 12 }} variant="light" />
          ))}
        </Stack>
        <Divider my="md" />
        <Box px={4}>
          <DatePicker value={nav.date} onChange={(d) => { if (d) { nav.setDate(d); setPage("agenda"); } }} size="sm" highlightToday />
        </Box>
        <Box mt="auto">
          <UnstyledButton w="100%" p="sm" className="row-hover" style={{ borderRadius: 14 }} onClick={() => setPage("perfil")}>
            <Group wrap="nowrap">
              <Avatar radius="xl" color="amber" variant="filled"><Text fw={800} size="sm" c="#1A2342">{initials}</Text></Avatar>
              <div style={{ minWidth: 0 }}><Text fw={700} size="sm" truncate>{user.name}</Text><Text size="xs" c="dimmed" truncate>{user.email}</Text></div>
            </Group>
          </UnstyledButton>
        </Box>
      </AppShell.Navbar>

      <AppShell.Main>
        <Container size={wide ? 1400 : page === "perfil" ? 820 : 760} px={0}>
          <AnimatePresence mode="wait">
            <motion.div key={page} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
              {page === "agenda" && <AgendaPage nav={nav} isDesktop={isDesktop} categories={categories} />}
              {page === "categorias" && <CategoriesPage categories={categories.list} onChanged={categories.reload} />}
              {page === "perfil" && <ProfilePage user={user} onProfile={onProfile} onLogout={onLogout} onLogoutEverywhere={onLogoutEverywhere} />}
            </motion.div>
          </AnimatePresence>
        </Container>
      </AppShell.Main>

      {!isDesktop && <AppShell.Footer style={{ backdropFilter: "blur(12px)", background: "color-mix(in srgb, var(--mantine-color-body) 88%, transparent)" }}>
        <nav className="bottomnav">
          {PAGES.map((p) => (
            <motion.button key={p.id} className={page === p.id ? "on" : ""} onClick={() => setPage(p.id)} whileTap={{ scale: 0.9 }}>
              {page === p.id && <motion.span layoutId="nav-pill" className="pill" transition={{ type: "spring", stiffness: 400, damping: 30 }} />}
              <p.icon size={22} style={{ position: "relative" }} />
              <span style={{ position: "relative" }}>{p.label}</span>
            </motion.button>
          ))}
        </nav>
      </AppShell.Footer>}
    </AppShell>
  );
}
