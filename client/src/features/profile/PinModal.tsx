import { useEffect, useState } from "react";
import { Button, Center, PinInput, Stack, Text } from "@mantine/core";
import { AnimatePresence, motion } from "motion/react";
import { ResponsiveSheet } from "../../shared/ui/ResponsiveSheet";
import { notifyError, notifyOk } from "../../shared/ui/notify";
import { authApi } from "../auth/authApi";

const STEPS = ["Digite seu PIN atual", "Escolha o novo PIN", "Repita o novo PIN"];

/** Trocar o PIN em 3 passos. Os outros aparelhos saem da conta. */
export function PinModal({ opened, onClose }: { opened: boolean; onClose: () => void }) {
  const [step, setStep] = useState(0);
  const [pins, setPins] = useState(["", "", ""]);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (opened) { setStep(0); setPins(["", "", ""]); } }, [opened]);

  async function next(v: string) {
    const p = [...pins]; p[step] = v; setPins(p);
    if (step < 2) return setTimeout(() => setStep(step + 1), 150);
    if (p[1] !== p[2]) { notifyError("Os PINs novos não são iguais"); setPins([p[0], "", ""]); return setStep(1); }
    setBusy(true);
    try {
      await authApi.changePin(p[0], p[1]);
      notifyOk("PIN trocado. Os outros aparelhos vão pedir login de novo.");
      onClose();
    } catch (e) {
      notifyError((e as Error).message);
      setPins(["", "", ""]); setStep(0);
    } finally { setBusy(false); }
  }

  return (
    <ResponsiveSheet opened={opened} onClose={onClose} title="Trocar PIN" size="sm">
      <Stack align="center" py="md">
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.2 }}>
            <Text fw={700} ta="center" mb="md">{STEPS[step]}</Text>
            <Center>
              <PinInput length={6} type="number" mask size="lg" inputMode="numeric" value={pins[step]} autoFocus disabled={busy}
                onChange={(v) => setPins((p) => p.map((x, i) => (i === step ? v : x)))} onComplete={next} />
            </Center>
          </motion.div>
        </AnimatePresence>
        <Text size="xs" c="dimmed">Passo {step + 1} de 3</Text>
        <Button variant="subtle" color="gray" onClick={onClose}>Cancelar</Button>
      </Stack>
    </ResponsiveSheet>
  );
}
