import { useEffect, useState } from "react";
import type { Theme } from "../../entities/types";

const COLORS = { dark: "#0E1530", light: "#F6F4EF" };

/** Aplica o tema na página. "system" segue o aparelho e muda junto com ele. */
export function useTheme(theme: Theme | null) {
  const pref = theme ?? (localStorage.getItem("lampada-theme") as Theme | null) ?? "system";
  const [systemDark, setSystemDark] = useState(() => matchMedia("(prefers-color-scheme: dark)").matches);

  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const fn = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", fn);
    return () => mq.removeEventListener("change", fn);
  }, []);

  const resolved = pref === "system" ? (systemDark ? "dark" : "light") : pref;
  useEffect(() => {
    document.documentElement.dataset.theme = resolved;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", COLORS[resolved]);
  }, [resolved]);
}
