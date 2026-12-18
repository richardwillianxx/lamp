import { useState } from "react";
import { api } from "../api";
import type { Category, Theme, User } from "../types";
import { Sheet } from "../components/Sheet";

interface Props {
  user: User;
  categories: Category[];
  onTheme: (t: Theme) => void;
  onLogout: () => void;
  onClose: () => void;
  onCategoriesChanged: () => void;
}

export function SettingsSheet({ user, categories, onTheme, onLogout, onClose, onCategoriesChanged }: Props) {
  const [editing, setEditing] = useState<Category | "new" | null>(null);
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
      <button className="crow" onClick={onLogout}><b style={{ color: "var(--late)" }}>Sair</b></button>
    </Sheet>
  );
}

function CategoryEditor({ cat, onClose, onSaved }: { cat: Category | null; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(cat?.name ?? "");
  const [icon, setIcon] = useState(cat?.icon ?? "⭐");
  const [color, setColor] = useState(cat?.color ?? "#5B9BFF");
  const [error, setError] = useState("");
  async function save() {
    try {
      if (cat) await api.updateCategory(cat.id, { name, icon, color });
      else await api.createCategory({ name, icon, color });
      onSaved();
    } catch (e) { setError((e as Error).message); }
  }
  async function remove() {
    if (!cat || !confirm(`Apagar a categoria "${cat.name}"? As atividades dela ficam sem categoria.`)) return;
    await api.deleteCategory(cat.id);
    onSaved();
  }
  return (
    <Sheet title={cat ? "Editar categoria" : "Nova categoria"} onClose={onClose}>
      <label htmlFor="cn">Nome</label>
      <input id="cn" className="inp" value={name} onChange={(e) => setName(e.target.value)} />
      <div className="two">
        <div><label htmlFor="ci">Ícone (emoji)</label><input id="ci" className="inp" value={icon} onChange={(e) => setIcon(e.target.value)} maxLength={8} /></div>
        <div><label htmlFor="cc">Cor</label><input id="cc" className="inp" type="color" value={color} onChange={(e) => setColor(e.target.value)} style={{ height: 48, padding: 4 }} /></div>
      </div>
      {error && <div className="err">{error}</div>}
      <button className="btn" style={{ marginTop: 18 }} onClick={save}>Salvar</button>
      {cat && <button className="btn danger" style={{ marginTop: 6 }} onClick={remove}>Apagar categoria</button>}
    </Sheet>
  );
}
