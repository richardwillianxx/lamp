import { useCallback, useEffect, useMemo, useState } from "react";
import type { Category } from "../../entities/types";
import { categoriesApi } from "./categoriesApi";

export const FALLBACK_COLOR = "#9AA3B5";

export function useCategories() {
  const [list, setList] = useState<Category[]>([]);
  const reload = useCallback(() => categoriesApi.list().then((r) => setList(r.categories)).catch(() => {}), []);
  useEffect(() => { reload(); }, [reload]);
  const byId = useMemo(() => new Map(list.map((c) => [c.id, c])), [list]);
  const colorOf = useCallback((id: number | null) => byId.get(id ?? -1)?.color ?? FALLBACK_COLOR, [byId]);
  const categoryOf = useCallback((id: number | null) => byId.get(id ?? -1), [byId]);
  return { list, byId, colorOf, categoryOf, reload };
}
