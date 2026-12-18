import { useState, type FormEvent } from "react";
import { Sheet } from "../../shared/ui/Sheet";
import { authApi } from "../auth/authApi";

/** Trocar a senha. Os outros aparelhos saem da conta; este continua logado. */
export function PasswordSheet({ onClose }: { onClose: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (next !== confirm) return setMsg({ ok: false, text: "As senhas novas não são iguais" });
    try {
      await authApi.changePassword(current, next);
      setMsg({ ok: true, text: "Senha trocada. Os outros aparelhos vão pedir login de novo." });
      setCurrent(""); setNext(""); setConfirm("");
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    }
  }

  return (
    <Sheet title="Trocar senha" onClose={onClose}>
      <form onSubmit={save}>
        <label htmlFor="pc">Senha atual</label>
        <input id="pc" className="inp" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" required />
        <label htmlFor="pn">Nova senha</label>
        <input id="pn" className="inp" type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" minLength={8} required />
        <label htmlFor="pn2">Confirmar nova senha</label>
        <input id="pn2" className="inp" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required />
        {msg && <div className={msg.ok ? "okmsg" : "err"}>{msg.text}</div>}
        <button className="btn" style={{ marginTop: 18 }}>Salvar</button>
      </form>
    </Sheet>
  );
}
