import { useState, type FormEvent } from "react";
import { activitiesApi, type ActivityInput } from "./activitiesApi";
import type { Activity, Category } from "../../entities/types";
import { WEEKDAY_SHORT, weekdayOf } from "../../shared/lib/dates";
import { Sheet } from "../../shared/ui/Sheet";

interface Props {
  activity: Activity | null; // null = nova
  date: string; // dia que estava aberto
  categories: Category[];
  onClose: () => void;
  onSaved: () => void;
}

const PRESETS: { label: string; days: number[] }[] = [
  { label: "Dias úteis", days: [0, 1, 2, 3, 4] },
  { label: "Todo dia", days: [0, 1, 2, 3, 4, 5, 6] },
  { label: "Fim de semana", days: [5, 6] },
];

export function ActivitySheet({ activity, date, categories, onClose, onSaved }: Props) {
  const [kind, setKind] = useState<"routine" | "event">(activity?.kind ?? "routine");
  const [title, setTitle] = useState(activity?.title ?? "");
  const [startTime, setStart] = useState(activity?.startTime ?? "08:00");
  const [endTime, setEnd] = useState(activity?.endTime ?? "");
  const [categoryId, setCat] = useState<number | null>(activity?.categoryId ?? categories[0]?.id ?? null);
  const [weekdays, setWeekdays] = useState<number[]>(activity?.weekdays.length ? activity.weekdays : [weekdayOf(date)]);
  const [eventDate, setEventDate] = useState(activity?.eventDate ?? date);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const toggle = (d: number) => setWeekdays((w) => (w.includes(d) ? w.filter((x) => x !== d) : [...w, d].sort()));

  async function save(e: FormEvent, asCopy = false) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const data: ActivityInput = {
      title, startTime, endTime: endTime || null, categoryId, kind,
      weekdays: kind === "routine" ? weekdays : [], eventDate: kind === "event" ? eventDate : null,
    };
    try {
      if (activity && !asCopy) await activitiesApi.update(activity.id, data);
      else await activitiesApi.create(asCopy ? { ...data, title: `${title} (cópia)` } : data);
      onSaved();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!activity || !confirm(`Apagar "${activity.title}"${activity.kind === "routine" ? " de todos os dias em que ela se repete" : ""}?`)) return;
    await activitiesApi.remove(activity.id);
    onSaved();
  }

  return (
    <Sheet title={activity ? "Editar atividade" : "Nova atividade"} onClose={onClose}>
      <form onSubmit={save}>
        <div className="seg">
          <button type="button" className={kind === "routine" ? "on" : ""} onClick={() => setKind("routine")}>Rotina</button>
          <button type="button" className={kind === "event" ? "on" : ""} onClick={() => setKind("event")}>★ Evento especial</button>
        </div>
        <label htmlFor="t">Nome</label>
        <input id="t" className="inp" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Violino" required autoFocus={!activity} />
        <div className="two">
          <div><label htmlFor="s">Início</label><input id="s" className="inp" type="time" value={startTime} onChange={(e) => setStart(e.target.value)} required /></div>
          <div><label htmlFor="e">Fim (opcional)</label><input id="e" className="inp" type="time" value={endTime} onChange={(e) => setEnd(e.target.value)} /></div>
        </div>
        <label>Categoria</label>
        <div className="cchips">
          {categories.map((c) => (
            <button type="button" key={c.id} className={"cchip" + (c.id === categoryId ? " on" : "")} style={{ ["--c" as string]: c.color }} onClick={() => setCat(c.id)}>
              {c.icon} {c.name}
            </button>
          ))}
        </div>
        {kind === "routine" ? (
          <>
            <label>Repete</label>
            <div className="rep">
              {WEEKDAY_SHORT.map((w, i) => (
                <button type="button" key={i} className={weekdays.includes(i) ? "on" : ""} onClick={() => toggle(i)} aria-pressed={weekdays.includes(i)}>{w}</button>
              ))}
            </div>
            <div className="cchips" style={{ marginTop: 8 }}>
              {PRESETS.map((p) => <button type="button" key={p.label} className="cchip" onClick={() => setWeekdays(p.days)}>{p.label}</button>)}
            </div>
          </>
        ) : (
          <>
            <label htmlFor="dt">Data</label>
            <input id="dt" className="inp" type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} required />
          </>
        )}
        {error && <div className="err">{error}</div>}
        <div className="two" style={{ marginTop: 18 }}>
          {activity && <button type="button" className="btn ghost" disabled={busy} onClick={(e) => save(e, true)}>Copiar</button>}
          <button className="btn" disabled={busy}>Salvar</button>
        </div>
        {activity && <button type="button" className="btn danger" style={{ marginTop: 6 }} onClick={remove}>Apagar atividade</button>}
      </form>
    </Sheet>
  );
}
