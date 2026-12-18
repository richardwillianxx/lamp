import { byStart, occursOn, type Occurrence, type Status } from "../../domain/activity.js";
import { invalid, notFound } from "../../domain/errors.js";
import { addDays, daysBetween, weekdayOf, type Day } from "../../domain/time.js";
import type { UnitOfWork } from "../ports.js";

export const MAX_RANGE_DAYS = 62;

export interface AgendaDay { date: Day; weekday: number; items: Occurrence[] }

export class AgendaService {
  constructor(private readonly uow: UnitOfWork) {}

  /** Cada dia do período, com as atividades daquele dia e o status de cada uma. */
  async range(userId: number, from: Day, to: Day): Promise<AgendaDay[]> {
    const span = daysBetween(from, to);
    if (span < 0 || span > MAX_RANGE_DAYS) throw invalid(`Período inválido (máximo ${MAX_RANGE_DAYS} dias)`);
    const { activities, logs } = this.uow.repos;
    const [acts, entries] = await Promise.all([activities.listForRange(userId, from, to), logs.listForRange(userId, from, to)]);
    const status = new Map(entries.map((e) => [`${e.activityId}|${e.day}`, e.status]));
    const sorted = [...acts].sort(byStart);
    return Array.from({ length: span + 1 }, (_, i) => {
      const date = addDays(from, i);
      return {
        date,
        weekday: weekdayOf(date),
        items: sorted.filter((a) => occursOn(a, date)).map((a) => ({ ...a, status: status.get(`${a.id}|${date}`) ?? null })),
      };
    });
  }

  async setStatus(userId: number, activityId: number, day: Day, value: Status | null) {
    const { activities, logs } = this.uow.repos;
    const a = await activities.findById(userId, activityId);
    if (!a) throw notFound("Atividade não encontrada");
    if (!occursOn(a, day)) throw invalid("A atividade não acontece nesse dia");
    if (value === null) await logs.clear(activityId, day);
    else await logs.set(activityId, day, value);
    return value;
  }

  late(userId: number) {
    return this.uow.repos.logs.listLate(userId);
  }
}
