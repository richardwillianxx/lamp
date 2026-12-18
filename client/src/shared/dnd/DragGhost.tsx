import type { DragState } from "./useDragDrop";

/** A "cópia" do item que segue o dedo/mouse. */
export function DragGhost({ drag }: { drag: DragState | null }) {
  if (!drag) return null;
  return (
    <div className="ghost" style={{ left: drag.x - drag.offsetX, top: drag.y - drag.offsetY, width: Math.min(drag.width, 420), borderLeftColor: drag.item.color }}>
      {drag.item.label}
    </div>
  );
}

/** Classe para destacar a área onde vai cair. */
export const dropClass = (drag: DragState | null, day: string) =>
  drag?.target?.day === day && drag.item.day !== day ? " dropover" : "";

/**
 * Linha que mostra onde o item vai entrar ao reordenar o mesmo dia.
 * Em outro dia não aparece: mudar de dia mantém o horário, então a posição é a do horário.
 */
export const showLineAt = (drag: DragState | null, day: string, index: number) =>
  drag?.item.day === day && drag.target?.day === day && drag.target.index === index;
