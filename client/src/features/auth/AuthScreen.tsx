import { useState, type FormEvent } from "react";
import { authApi } from "./authApi";
import type { User } from "../../entities/types";
import { Lantern, VERSE, VERSE_REF } from "../../shared/ui/Lantern";

export function AuthScreen({ onLogin }: { onLogin: (u: User) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (mode === "register" && password !== confirm) return setError("As senhas não são iguais");
    setBusy(true);
    try {
      const { user } = mode === "login" ? await authApi.login(email, password) : await authApi.register(name, email, password);
      onLogin(user);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app">
      <form className="auth" onSubmit={submit}>
        <div className="c" style={{ color: "var(--text)" }}><Lantern size={84} /></div>
        <div className="brand">lâmpada</div>
        <div className="verse">{VERSE}<br />— {VERSE_REF}</div>

        {mode === "register" && (
          <>
            <label htmlFor="name">Nome</label>
            <input id="name" className="inp" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
          </>
        )}
        <label htmlFor="email">E-mail</label>
        <input id="email" className="inp" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        <label htmlFor="pw">Senha</label>
        <div style={{ position: "relative" }}>
          <input id="pw" className="inp" type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={mode === "register" ? 8 : undefined} required />
          <button type="button" className="muted" style={{ position: "absolute", right: 12, top: 12 }} onClick={() => setShow(!show)} aria-label="Mostrar senha">
            {show ? "🙈" : "👁"}
          </button>
        </div>
        {mode === "register" && (
          <>
            <label htmlFor="pw2">Confirmar senha</label>
            <input id="pw2" className="inp" type={show ? "text" : "password"} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required />
            <div className="muted small" style={{ marginTop: 6 }}>Mínimo 8 caracteres.</div>
          </>
        )}
        {error && <div className="err">{error}</div>}
        <button className="btn" style={{ marginTop: 20 }} disabled={busy}>{busy ? "Aguarde…" : mode === "login" ? "Entrar" : "Criar conta"}</button>
        <p className="muted c small" style={{ marginTop: 16 }}>
          {mode === "login" ? "Não tem conta? " : "Já tem conta? "}
          <button type="button" className="link" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>
            {mode === "login" ? "Criar conta" : "Entrar"}
          </button>
        </p>
      </form>
    </div>
  );
}
