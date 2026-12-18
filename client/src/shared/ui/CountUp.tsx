import { useEffect, useState } from "react";
import { animate } from "motion/react";

/** Número que "sobe" até o valor quando aparece. */
export function CountUp({ value, suffix = "" }: { value: number; suffix?: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const c = animate(0, value, { duration: 0.9, ease: "easeOut", onUpdate: (v) => setN(Math.round(v)) });
    return () => c.stop();
  }, [value]);
  return <>{n}{suffix}</>;
}
