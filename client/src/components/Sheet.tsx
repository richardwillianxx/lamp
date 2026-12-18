import type { ReactNode } from "react";

export function Sheet({ title, onClose, children, right }: { title: string; onClose: () => void; children: ReactNode; right?: ReactNode }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <div className="handle" />
        <div className="sht">
          <span>{title}</span>
          {right ?? <button className="ibtn" onClick={onClose} aria-label="Fechar">✕</button>}
        </div>
        {children}
      </div>
    </div>
  );
}
