import { useCallback, useEffect, useMemo, useState } from "react";
import { api, ApiError } from "./api";
import type { Activity, AgendaDay, AgendaItem, Category, LateItem, Status, Theme, User } from "./types";
import {
  MONTHS, WEEKDAY_SHORT, addDays, addMonths, endOfMonth, fromDay, longDate, shortDate, startOfMonth, startOfWeek, today,
} from "./dates";
import { Lantern } from "./components/Lantern";
import { Auth } from "./screens/Auth";
import { DayView } from "./screens/DayView";
import { WeekView } from "./screens/WeekView";
import { MonthView } from "./screens/MonthView";
import { ActivitySheet } from "./screens/ActivitySheet";
import { CopyDaySheet } from "./screens/CopyDaySheet";
import { LateSheet } from "./screens/LateSheet";
import { SettingsSheet } from "./screens/SettingsSheet";

type View = "Dia" | "Semana" | "Mês";
type Modal =
  | { type: "activity"; activity: Activity | null }
  | { type: "copy"; from: number }
  | { type: "late" }
  | { type: "settings" }
  | null;

function useResolvedTheme(theme: Theme | undefined) {
  const [systemDark, setSystemDark] = useState(() => matchMedia("(prefers-color-scheme: dark)").matches);
  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const fn = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", fn);
    return () => mq.removeEventListener("change", fn);
  }, []);
  const resolved = theme === "light" ? "light" : theme === "dark" ? "dark" : systemDark ? "dark" : "light";
  useEffect(() => {
    document.documentElement.dataset.theme = resolved;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", resolved === "dark" ? "#0E1530" : "#F6F4EF");
  }, [resolved]);
  return resolved;
}

export default function App() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useResolvedTheme(user?.theme ?? (localStorage.getItem("lampada-theme") as Theme | null) ?? "system");

  useEffect(() => {
    api.me().then((r) => setUser(r.user)).catch(() => setUser(null));
  }, []);

  if (user === undefined) return <div className="app" />;
  if (!user) return <Auth onLogin={setUser} />;
  return <Main user={user} setUser={setUser} />;
}

function Main({ user, setUser }: { user: User; setUser: (u: User | null) => void }) {
  const [view, setView] = useState<View>("Dia");
  const [date, setDate] = useState(today());
  const [days, setDays] = useState<AgendaDay[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [late, setLate] = useState<LateItem[]>([]);
  const [modal, setModal] = useState<Modal>(null);
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const range = useMemo(() => {
    if (view === "Mês") return { from: startOfMonth(date), to: endOfMonth(date) };
    const from = startOfWeek(date);
    return { from, to: addDays(from, 6) };
  }, [view, date]);

  const load = useCallback(async () => {
    try {
      const [a, l] = await Promise.all([api.agenda(range.from, range.to), api.late()]);
      setDays(a.days);
      setLate(l.late);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setUser(null);
    }
  }, [range.from, range.to, setUser]);

  const loadCategories = useCallback(() => api.categories().then((r) => setCategories(r.categories)), []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { loadCategories(); }, [loadCategories]);
  // atualiza o "agora" a cada minuto
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 60000); return () => clearInterval(t); }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t); }, [toast]);

  async function setStatus(item: AgendaItem, status: Status, day = date) {
    const prev = item.status;
    setDays((ds) => ds.map((d) => (d.date !== day ? d : { ...d, items: d.items.map((i) => (i.id === item.id ? { ...i, status } : i)) })));
    await api.setStatus(item.id, day, status);
    load();
    const msg = status === "done" ? `✔ ${item.title} marcado como feito` : status === "late" ? `⏰ ${item.title} marcado como atrasado` : `${item.title} desmarcado`;
    setToast({ msg, undo: async () => { await api.setStatus(item.id, day, prev); load(); } });
  }

  async function changeTheme(theme: Theme) {
    localStorage.setItem("lampada-theme", theme);
    const r = await api.setTheme(theme);
    setUser(r.user);
  }

  async function logout() {
    await api.logout();
    setUser(null);
  }

  function step(n: number) {
    if (view === "Dia") setDate(addDays(date, n));
    else if (view === "Semana") setDate(addDays(date, 7 * n));
    else setDate(addMonths(date, n));
  }

  const week = days.length === 7 ? days : [];
  const dayData = days.find((d) => d.date === date);
  const title =
    view === "Dia" ? longDate(date)
    : view === "Semana" ? `${shortDate(range.from)} – ${shortDate(range.to)}`
    : `${MONTHS[fromDay(date).getMonth()][0].toUpperCase()}${MONTHS[fromDay(date).getMonth()].slice(1)} ${fromDay(date).getFullYear()}`;

  return (
    <div className="app">
      <div className={"shell" + (view === "Semana" ? " wide" : "")}>
        <div className="hd">
          <span className="logo"><span style={{ color: "var(--text)", display: "flex" }}><Lantern size={30} /></span>lâmpada</span>
          <button className="ibtn" onClick={() => setModal({ type: "settings" })} aria-label="Configurações">⚙</button>
        </div>
        <div className="tabs" role="tablist">
          {(["Dia", "Semana", "Mês"] as View[]).map((v) => (
            <button key={v} role="tab" aria-selected={view === v} className={view === v ? "on" : ""} onClick={() => setView(v)}>{v}</button>
          ))}
        </div>
        <div className="date">
          {title}
          <span className="nav">
            {date !== today() && <button className="ibtn" style={{ width: "auto", padding: "0 10px", fontSize: 12, fontWeight: 700 }} onClick={() => setDate(today())}>Hoje</button>}
            <button className="ibtn" onClick={() => step(-1)} aria-label="Anterior">‹</button>
            <button className="ibtn" onClick={() => step(1)} aria-label="Próximo">›</button>
          </span>
        </div>

        {view === "Dia" && (
          <div className="days">
            {week.map((d, i) => (
              <button key={d.date} className={"d" + (d.date === date ? " on" : "") + (d.date === today() ? " today" : "")} onClick={() => setDate(d.date)}>
                <small>{WEEKDAY_SHORT[i]}</small><b>{fromDay(d.date).getDate()}</b>
              </button>
            ))}
          </div>
        )}

        {late.length > 0 && (
          <button className="latebar" onClick={() => setModal({ type: "late" })}>
            <span>⏰ {late.length} {late.length === 1 ? "atividade atrasada" : "atividades atrasadas"}</span><b>ver ›</b>
          </button>
        )}

        {view === "Dia" && <DayView day={dayData} categories={catMap} onStatus={(i, s) => setStatus(i, s)} onOpen={(i) => setModal({ type: "activity", activity: i })} />}
        {view === "Semana" && <WeekView days={days} categories={catMap} selected={date} onPick={(d) => { setDate(d); setView("Dia"); }} onCopy={(w) => setModal({ type: "copy", from: w })} />}
        {view === "Mês" && <MonthView days={days} categories={catMap} selected={date} onPick={(d) => { setDate(d); setView("Dia"); }} />}
      </div>

      <button className="fab" onClick={() => setModal({ type: "activity", activity: null })} aria-label="Nova atividade">＋</button>

      {toast && (
        <div className="toast">
          <span>{toast.msg}</span>
          {toast.undo && <button className="link" onClick={() => { toast.undo?.(); setToast(null); }}>desfazer</button>}
        </div>
      )}

      {modal?.type === "activity" && (
        <ActivitySheet activity={modal.activity} date={date} categories={categories} onClose={() => setModal(null)} onSaved={() => { setModal(null); load(); }} />
      )}
      {modal?.type === "copy" && (
        <CopyDaySheet from={modal.from} onClose={() => setModal(null)} onDone={(msg) => { setModal(null); setToast({ msg }); load(); }} />
      )}
      {modal?.type === "late" && (
        <LateSheet items={late} categories={catMap} onClose={() => setModal(null)}
          onDone={async (i) => { await api.setStatus(i.id, i.day, "done"); load(); }}
          onOpenDay={(d) => { setModal(null); setDate(d); setView("Dia"); }} />
      )}
      {modal?.type === "settings" && (
        <SettingsSheet user={user} categories={categories} onTheme={changeTheme} onLogout={logout} onClose={() => setModal(null)} onCategoriesChanged={() => { loadCategories(); load(); }} />
      )}
    </div>
  );
}
