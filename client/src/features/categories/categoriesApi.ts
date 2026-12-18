import { http } from "../../shared/api/http";
import type { Category } from "../../entities/types";

export type CategoryInput = Pick<Category, "name" | "color" | "icon">;

export const categoriesApi = {
  list: () => http.get<{ categories: Category[] }>("/api/categories"),
  create: (c: CategoryInput) => http.post<{ category: Category }>("/api/categories", c),
  update: (id: number, c: Partial<CategoryInput>) => http.patch<{ category: Category }>(`/api/categories/${id}`, c),
  remove: (id: number) => http.delete(`/api/categories/${id}`),
};
