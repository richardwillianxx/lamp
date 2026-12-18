import { invalid } from "./errors.js";
import { fromMinutes, toMinutes, weekdayOf, type Day, type Time, type Weekday } from "./time.js";

export type ActivityKind = "routine" | "event";
export type Status = "done" | "late";

/** Rotina: repete nos dias da semana. Evento: acontece uma vez, numa data. */
export interface Activity {
  id: number;
  title: string;
  categoryId: number | null;
  startTime: Time;
  endTime: Time | null;
  kind: ActivityKind;
  weekdays: Weekday[];
  eventDate: Day | null;
  position: number;
}
export type ActivityDraft = Omit<Activity, "id">;

export interface Occurrence extends Activity {
  status: Status | null;
}

export const MAX_ACTIVITIES_PER_USER = 1000;

/** Garante as regras de uma atividade e devolve a versão normalizada. */
export function normalizeActivity(d: ActivityDraft): ActivityDraft {
  const title = d.title.trim();
  if (!title) throw invalid("Dê um nome");
  if (d.endTime && toMinutes(d.endTime) <= toMinutes(d.startTime)) throw invalid("O fim precisa ser depois do início");
  if (d.kind === "routine") {
    const weekdays = [...new Set(d.weekdays)].sort((a, b) => a - b);
    if (!weekdays.length) throw invalid("Escolha pelo menos um dia da semana");
    return { ...d, title, weekdays, eventDate: null };
  }
  if (!d.eventDate) throw invalid("Escolha a data do evento");
  return { ...d, title, weekdays: [] };
}

export function occursOn(a: Activity, day: Day) {
  return a.kind === "routine" ? a.weekdays.includes(weekdayOf(day)) : a.eventDate === day;
}

export function byStart(a: Activity, b: Activity) {
  return a.startTime.localeCompare(b.startTime) || a.position - b.position || a.id - b.id;
}

/** Rotina que vale para mais de um dia: mexer numa ocorrência pede separar aquele dia. */
export function isShared(a: Activity) {
  return a.kind === "routine" && a.weekdays.length > 1;
}

/**
 * Separa um dia da semana de uma rotina compartilhada.
 * Devolve os dias que ficam na original e o rascunho da nova rotina, só daquele dia.
 */
export function detachWeekday(a: Activity, weekday: Weekday) {
  if (!a.weekdays.includes(weekday)) throw invalid("A atividade não acontece nesse dia");
  const { id: _id, ...rest } = a;
  return {
    remaining: a.weekdays.filter((w) => w !== weekday),
    copy: { ...rest, weekdays: [weekday] } as ActivityDraft,
  };
}

/** Mover uma ocorrência de um dia para outro (mantém o horário). */
export function planMove(a: Activity, from: Day, to: Day): Partial<ActivityDraft> {
  if (!occursOn(a, from)) throw invalid("A atividade não acontece nesse dia");
  if (a.kind === "event") return { eventDate: to };
  const fw = weekdayOf(from);
  const tw = weekdayOf(to);
  if (fw === tw) return {};
  return { weekdays: [...new Set([...a.weekdays.filter((w) => w !== fw), tw])].sort((x, y) => x - y) };
}

export interface SlotChange {
  id: number;
  startTime: Time;
  endTime: Time | null;
  position: number;
}

/**
 * Reordenar um dia: os horários de início do dia ficam onde estão,
 * e as atividades trocam de lugar na nova ordem, cada uma mantendo sua duração.
 * Devolve só o que mudou.
 */
export function planReorder(dayItems: Activity[], orderedIds: number[]): SlotChange[] {
  const items = [...dayItems].sort(byStart);
  const ids = new Set(items.map((i) => i.id));
  if (orderedIds.length !== items.length || new Set(orderedIds).size !== items.length || !orderedIds.every((id) => ids.has(id))) {
    throw invalid("A nova ordem precisa ter todas as atividades do dia");
  }
  const slots = items.map((i) => i.startTime);
  const byId = new Map(items.map((i) => [i.id, i]));
  const changes: SlotChange[] = [];
  orderedIds.forEach((id, index) => {
    const a = byId.get(id)!;
    const startTime = slots[index];
    const endTime = a.endTime ? fromMinutes(toMinutes(startTime) + toMinutes(a.endTime) - toMinutes(a.startTime)) : null;
    if (startTime !== a.startTime || endTime !== a.endTime || index !== a.position) {
      changes.push({ id, startTime, endTime, position: index });
    }
  });
  return changes;
}
