import { useCallback, useEffect, useRef, useState } from "react";
import type { AgendaDay, AgendaItem, LateItem, Status } from "../../entities/types";
import { activitiesApi } from "../activities/activitiesApi";
import { insertAt, moveItem, reorderDay } from "./localPlan";

/**
 * Agenda do período aberto + atrasados.
 * As ações mudam a tela na hora (otimista) e depois confirmam com o servidor.
 */
export function useAgenda(range: { from: string; to: string }, onError: (msg: string) => void) {
  const [days, setDays] = useState<AgendaDay[]>([]);
  const [late, setLate] = useState<LateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const req = useRef(0);

  const reload = useCallback(async () => {
    const n = ++req.current;
    try {
      const [a, l] = await Promise.all([activitiesApi.agenda(range.from, range.to), activitiesApi.late()]);
      if (n !== req.current) return; // resposta velha (o usuário já trocou de período)
      setDays(a.days);
      setLate(l.late);
    } catch (e) {
      onError((e as Error).message);
    } finally {
      if (n === req.current) setLoading(false);
    }
  }, [range.from, range.to, onError]);

  useEffect(() => { setLoading(true); reload(); }, [reload]);

  /** Roda a mudança local, chama a API e recarrega (desfaz se der erro). */
  const optimistic = useCallback(async (local: (d: AgendaDay[]) => AgendaDay[], remote: () => Promise<unknown>) => {
    setDays(local);
    try {
      await remote();
    } catch (e) {
      onError((e as Error).message);
    }
    await reload();
  }, [reload, onError]);

  const setStatus = useCallback((item: AgendaItem, day: string, status: Status) =>
    optimistic(
      (ds) => ds.map((d) => (d.date !== day ? d : { ...d, items: d.items.map((i) => (i.id === item.id ? { ...i, status } : i)) })),
      () => activitiesApi.setStatus(item.id, day, status),
    ), [optimistic]);

  const reorder = useCallback((day: string, itemId: number, index: number) => {
    const d = days.find((x) => x.date === day);
    if (!d) return;
    const ids = insertAt(d.items.map((i) => i.id), itemId, index);
    if (ids.every((id, i) => id === d.items[i].id)) return; // não mudou
    return optimistic((ds) => ds.map((x) => (x.date === day ? reorderDay(x, ids) : x)), () => activitiesApi.reorder(day, ids));
  }, [days, optimistic]);

  const move = useCallback((item: AgendaItem, from: string, to: string) => {
    if (from === to) return;
    return optimistic((ds) => moveItem(ds, item, from, to), () => activitiesApi.move(item.id, from, to));
  }, [optimistic]);

  return { days, late, loading, reload, setStatus, reorder, move };
}
