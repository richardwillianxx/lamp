import {
  MAX_ACTIVITIES_PER_USER, byStart, detachWeekday, isShared, normalizeActivity, occursOn, planMove, planReorder,
  type Activity, type ActivityDraft,
} from "../../domain/activity.js";
import { invalid, limitReached, notFound } from "../../domain/errors.js";
import { weekdayOf, type Day, type Weekday } from "../../domain/time.js";
import type { Repositories, UnitOfWork } from "../ports.js";

export type ActivityInput = Omit<ActivityDraft, "position"> & { position?: number };

export class ActivityService {
  constructor(private readonly uow: UnitOfWork) {}

  list(userId: number) {
    return this.uow.repos.activities.list(userId);
  }

  async create(userId: number, input: ActivityInput) {
    const r = this.uow.repos;
    if ((await r.activities.count(userId)) >= MAX_ACTIVITIES_PER_USER) throw limitReached("Limite de atividades atingido");
    const draft = normalizeActivity({ ...input, position: input.position ?? 0 });
    await this.checkCategory(r, userId, draft.categoryId);
    return r.activities.create(userId, draft);
  }

  async update(userId: number, id: number, patch: Partial<ActivityInput>) {
    const r = this.uow.repos;
    const current = await this.get(r, userId, id);
    const { id: _id, ...base } = current;
    const draft = normalizeActivity({ ...base, ...stripUndefined(patch) });
    await this.checkCategory(r, userId, draft.categoryId);
    return r.activities.update(userId, id, draft);
  }

  async remove(userId: number, id: number) {
    if (!(await this.uow.repos.activities.remove(userId, id))) throw notFound("Atividade não encontrada");
  }

  /** Copia as rotinas de um dia da semana para outros (substituindo ou somando). */
  copyDay(userId: number, from: Weekday, to: Weekday[], mode: "replace" | "merge") {
    const targets = [...new Set(to.filter((d) => d !== from))].sort((a, b) => a - b);
    if (!targets.length) throw invalid("Escolha outro dia");
    return this.uow.transaction(async (r) => {
      const source = await r.activities.listRoutinesOn(userId, from);
      if (mode === "replace") await r.activities.removeWeekdays(userId, targets);
      for (const s of source) {
        const { id: _id, ...draft } = s;
        await r.activities.create(userId, { ...draft, weekdays: targets });
      }
      return { copied: source.length, to: targets };
    });
  }

  /** Arrastar uma atividade para outro dia. */
  move(userId: number, id: number, from: Day, to: Day) {
    return this.uow.transaction(async (r) => {
      const a = await this.get(r, userId, id);
      const patch = planMove(a, from, to);
      if (!Object.keys(patch).length) return a;
      const { id: _id, ...base } = a;
      const moved = await r.activities.update(userId, id, normalizeActivity({ ...base, ...patch }));
      if (a.kind === "event") await r.logs.clear(id, from); // o status do dia antigo não vale mais
      return moved;
    });
  }

  /** Arrastar para cima/baixo: nova ordem das atividades de um dia. */
  reorder(userId: number, day: Day, orderedIds: number[]) {
    return this.uow.transaction(async (r) => {
      const items = (await r.activities.listForRange(userId, day, day)).filter((a) => occursOn(a, day)).sort(byStart);
      const changes = planReorder(items, orderedIds);
      const byId = new Map(items.map((a) => [a.id, a]));
      const wd = weekdayOf(day);
      for (const c of changes) {
        const a = byId.get(c.id)!;
        const { id: _id, ...base } = a;
        const next = { ...base, startTime: c.startTime, endTime: c.endTime, position: c.position };
        if (isShared(a) && c.startTime !== a.startTime) {
          // Mudar o horário só neste dia da semana: separa uma rotina própria para ele.
          const { remaining, copy } = detachWeekday(a, wd);
          await r.activities.update(userId, a.id, { ...base, weekdays: remaining });
          const created = await r.activities.create(userId, { ...copy, startTime: c.startTime, endTime: c.endTime, position: c.position });
          await r.logs.reassign(a.id, created.id, day);
        } else {
          await r.activities.update(userId, a.id, next);
        }
      }
      return { changed: changes.length };
    });
  }

  private async get(r: Repositories, userId: number, id: number): Promise<Activity> {
    const a = await r.activities.findById(userId, id);
    if (!a) throw notFound("Atividade não encontrada");
    return a;
  }

  private async checkCategory(r: Repositories, userId: number, categoryId: number | null) {
    if (categoryId != null && !(await r.categories.exists(userId, categoryId))) throw invalid("Categoria inválida");
  }
}

function stripUndefined<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;
}
