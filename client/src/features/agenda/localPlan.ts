// Prévia local (otimista) das mudanças de arrastar, igual à regra do servidor,
// para a tela responder na hora enquanto a API confirma.
import type { AgendaDay, AgendaItem } from "../../entities/types";
import { minutesOf, timeOf, weekdayOf } from "../../shared/lib/dates";

export function reorderDay(day: AgendaDay, orderedIds: number[]): AgendaDay {
  const slots = day.items.map((i) => i.startTime);
  const byId = new Map(day.items.map((i) => [i.id, i]));
  const items = orderedIds.map((id, index): AgendaItem => {
    const it = byId.get(id)!;
    const startTime = slots[index];
    const endTime = it.endTime ? timeOf(minutesOf(startTime) + minutesOf(it.endTime) - minutesOf(it.startTime)) : null;
    return { ...it, startTime, endTime, position: index };
  });
  return { ...day, items };
}

export function moveItem(days: AgendaDay[], item: AgendaItem, from: string, to: string): AgendaDay[] {
  const toWd = weekdayOf(to);
  const fromWd = weekdayOf(from);
  return days.map((d) => {
    let items = d.items;
    const affected = item.kind === "event" ? d.date === from : d.weekday === fromWd;
    const target = item.kind === "event" ? d.date === to : d.weekday === toWd;
    if (affected) items = items.filter((i) => i.id !== item.id);
    if (target && !items.some((i) => i.id === item.id)) {
      items = [...items, { ...item, status: null }].sort((a, b) => a.startTime.localeCompare(b.startTime));
    }
    return items === d.items ? d : { ...d, items };
  });
}

/** Nova ordem dos ids do dia, com o item colocado na posição index. */
export function insertAt(ids: number[], id: number, index: number) {
  const rest = ids.filter((x) => x !== id);
  rest.splice(Math.max(0, Math.min(index, rest.length)), 0, id);
  return rest;
}
