import { useState } from "react";
import { activitiesApi } from "./activitiesApi";
import { WEEKDAY_NAME, WEEKDAY_SHORT } from "../../shared/lib/dates";
import { Sheet } from "../../shared/ui/Sheet";

export function CopyDaySheet({ from, onClose, onDone }: { from: number; onClose: () => void; onDone: (msg: string) => void }) {
  const [to, setTo] = useState<number[]>([]);
  const [mode, setMode] = useState<"replace" | "merge">("replace");
  const [error, setError] = useState("");

  async function copy() {
    setError("");
    try {
      const r = await activitiesApi.copyDay(from, to, mode);
      onDone(`${r.copied} atividades copiadas`);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <Sheet title={`Copiar ${WEEKDAY_NAME[from].toLowerCase()}`} onClose={onClose}>
      <div className="muted small">Para quais dias? (vale para todas as semanas)</div>
      <div className="rep" style={{ margin: "14px 0" }}>
        {WEEKDAY_SHORT.map((w, i) => (
          <button key={i} disabled={i === from} className={to.includes(i) ? "on" : ""}
            onClick={() => setTo((t) => (t.includes(i) ? t.filter((x) => x !== i) : [...t, i]))}>{w}</button>
        ))}
      </div>
      <button className="opt" onClick={() => setMode("replace")}><span className={"radio" + (mode === "replace" ? " on" : "")} />Substituir o que já tem nesses dias</button>
      <button className="opt" onClick={() => setMode("merge")}><span className={"radio" + (mode === "merge" ? " on" : "")} />Juntar com o que já tem</button>
      {error && <div className="err">{error}</div>}
      <div className="two" style={{ marginTop: 16 }}>
        <button className="btn ghost" onClick={onClose}>Cancelar</button>
        <button className="btn" disabled={!to.length} onClick={copy}>Copiar</button>
      </div>
    </Sheet>
  );
}
