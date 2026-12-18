import { useState } from "react";
import type { Category, Theme, User } from "../../entities/types";
import { Sheet } from "../../shared/ui/Sheet";
import { CategoryEditor } from "../categories/CategoryEditor";
import { PasswordSheet } from "./PasswordSheet";

interface Props {
  user: User;
  categories: Category[];
  onTheme: (t: Theme) => void;
  onLogout: () => void;
  onLogoutEverywhere: () => void;
  onClose: () => void;
  onCategoriesChanged: () => void;
}

export function SettingsSheet({ user, categories, onTheme, onLogout, onLogoutEverywhere, onClose, onCategoriesChanged }: Props) {
  const [editing, setEditing] = useState<Category | "new" | null>(null);
  const [password, setPassword] = useState(false);
  if (password) return <PasswordSheet onClose={() => setPassword(false)} />;
  if (editing) return <CategoryEditor cat={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); onCategoriesChanged(); }} />;
  return (
    <Sheet title="Configurações" onClose={onClose}>
      <div className="prof">
        <span className="av">{user.name.slice(0, 1).toUpperCase()}</span>
        <div><b>{user.name}</b><div className="muted small">{user.email}</div></div>
      </div>
      <div className="sub">Tema</div>
      <div className="seg">
        {([["light", "☀ Claro"], ["dark", "☾ Escuro"], ["system", "⚙ Sistema"]] as const).map(([t, l]) => (
          <button key={t} className={user.theme === t ? "on" : ""} onClick={() => onTheme(t)}>{l}</button>
        ))}
      </div>
      <div className="sub">Categorias</div>
      {categories.map((c) => (
        <button key={c.id} className="crow" onClick={() => setEditing(c)}>
          <span className="ic" style={{ background: c.color + "30" }}>{c.icon}</span><b>{c.name}</b><span className="sw" style={{ background: c.color }} /><span className="muted">›</span>
        </button>
      ))}
      <button className="btn ghost" style={{ marginTop: 6 }} onClick={() => setEditing("new")}>＋ Nova categoria</button>
      <div className="sub">Conta</div>
      <button className="crow" onClick={() => setPassword(true)}><b>Trocar senha</b><span className="muted">›</span></button>
      <button className="crow" onClick={() => confirm("Sair da conta em todos os aparelhos (celular, computador…)?") && onLogoutEverywhere()}><b>Sair de todos os aparelhos</b></button>
      <button className="crow" onClick={onLogout}><b style={{ color: "var(--late)" }}>Sair</b></button>
    </Sheet>
  );
}

