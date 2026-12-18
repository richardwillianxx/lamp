import { useState } from "react";
import type { Category } from "../../entities/types";
import { Sheet } from "../../shared/ui/Sheet";
import { categoriesApi } from "./categoriesApi";

export function CategoryEditor({ cat, onClose, onSaved }: { cat: Category | null; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(cat?.name ?? "");
  const [icon, setIcon] = useState(cat?.icon ?? "⭐");
  const [color, setColor] = useState(cat?.color ?? "#5B9BFF");
  const [error, setError] = useState("");
  async function save() {
    try {
      if (cat) await categoriesApi.update(cat.id, { name, icon, color });
      else await categoriesApi.create({ name, icon, color });
      onSaved();
    } catch (e) { setError((e as Error).message); }
  }
  async function remove() {
    if (!cat || !confirm(`Apagar a categoria "${cat.name}"? As atividades dela ficam sem categoria.`)) return;
    await categoriesApi.remove(cat.id);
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
