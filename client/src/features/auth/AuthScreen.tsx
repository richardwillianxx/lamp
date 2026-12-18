import { useState, type FormEvent } from "react";
import { Anchor, Box, Button, Center, Paper, PinInput, Stack, Text, TextInput, Title } from "@mantine/core";
import { IconMail, IconUser } from "@tabler/icons-react";
import { AnimatePresence, motion } from "motion/react";
import type { User } from "../../entities/types";
import { Lantern, VERSE, VERSE_REF } from "../../shared/ui/Lantern";
import { authApi } from "./authApi";

type Mode = "login" | "register";

/** Entrada: e-mail + PIN de 6 números (no celular abre o teclado numérico, como o de telefone). */
export function AuthScreen({ onLogin }: { onLogin: (u: User) => void }) {
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pin, setPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(0);

  async function submit(e?: FormEvent, pinNow = pin) {
    e?.preventDefault();
    setError("");
    if (pinNow.length !== 6) return fail("Digite os 6 números do PIN");
    if (mode === "register" && pinNow !== confirm) return fail("Os dois PINs não são iguais");
    setBusy(true);
    try {
      const { user } = mode === "login" ? await authApi.login(email, pinNow) : await authApi.register(name, email, pinNow);
      onLogin(user);
    } catch (err) {
      fail((err as Error).message);
      setPin("");
    } finally {
      setBusy(false);
    }
  }
  function fail(msg: string) {
    setError(msg);
    setShake((n) => n + 1);
  }
  function switchMode() {
    setMode(mode === "login" ? "register" : "login");
    setError(""); setPin(""); setConfirm("");
  }

  return (
    <Box mih="100dvh" pos="relative">
      <div className="auth-bg"><span /><span /><span /></div>
      <Center mih="100dvh" p="md" pos="relative" style={{ zIndex: 1 }}>
        <motion.div initial={{ opacity: 0, y: 30, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 140, damping: 18 }} style={{ width: "100%", maxWidth: 420 }}>
          <Paper p={{ base: "xl", sm: 36 }} radius={28} shadow="xl" withBorder style={{ backdropFilter: "blur(14px)", background: "color-mix(in srgb, var(--lp-surface) 86%, transparent)" }}>
            <Stack align="center" gap={6} mb="lg">
              <motion.div initial={{ scale: 0.4, rotate: -12, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ delay: 0.15, type: "spring", stiffness: 180 }}>
                <Lantern size={76} glow />
              </motion.div>
              <Title order={1} fz={34} lts={-0.5}>lâmpada</Title>
              <Text className="verse" maw={300}>{VERSE}<br />— {VERSE_REF}</Text>
            </Stack>

            <motion.form key={shake} onSubmit={submit} animate={shake ? { x: [0, -10, 10, -8, 8, -4, 4, 0] } : {}} transition={{ duration: 0.45 }}>
              <Stack gap="sm">
                <AnimatePresence initial={false} mode="popLayout">
                  {mode === "register" && (
                    <motion.div key="name" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
                      <TextInput label="Seu nome" leftSection={<IconUser size={18} />} value={name} onChange={(e) => setName(e.currentTarget.value)} autoComplete="name" required />
                    </motion.div>
                  )}
                </AnimatePresence>
                <TextInput label="E-mail" type="email" leftSection={<IconMail size={18} />} value={email} onChange={(e) => setEmail(e.currentTarget.value)} autoComplete="email" required />

                <Box>
                  <Text size="sm" fw={600} mb={6}>{mode === "login" ? "PIN" : "Crie um PIN de 6 números"}</Text>
                  <Center>
                    <PinInput length={6} type="number" mask size="lg" gap="xs" radius="md" value={pin} onChange={setPin}
                      inputMode="numeric" oneTimeCode={false} aria-label="PIN"
                      onComplete={(v) => mode === "login" && email && submit(undefined, v)} />
                  </Center>
                </Box>
                <AnimatePresence initial={false}>
                  {mode === "register" && (
                    <motion.div key="confirm" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
                      <Text size="sm" fw={600} mb={6}>Repita o PIN</Text>
                      <Center><PinInput length={6} type="number" mask size="lg" gap="xs" radius="md" value={confirm} onChange={setConfirm} inputMode="numeric" aria-label="Confirmar PIN" /></Center>
                    </motion.div>
                  )}
                </AnimatePresence>

                <AnimatePresence>
                  {error && (
                    <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                      <Text c="red" size="sm" ta="center" fw={600}>{error}</Text>
                    </motion.div>
                  )}
                </AnimatePresence>

                <Button type="submit" size="lg" fullWidth mt="xs" loading={busy}>{mode === "login" ? "Entrar" : "Criar conta"}</Button>
                <Text size="sm" ta="center" c="dimmed">
                  {mode === "login" ? "Ainda não tem conta? " : "Já tem conta? "}
                  <Anchor component="button" type="button" fw={700} onClick={switchMode}>{mode === "login" ? "Criar conta" : "Entrar"}</Anchor>
                </Text>
              </Stack>
            </motion.form>
          </Paper>
        </motion.div>
      </Center>
    </Box>
  );
}
