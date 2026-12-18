import type { CategoryDraft } from "../../domain/category.js";
import { notFound } from "../../domain/errors.js";
import type { UnitOfWork } from "../ports.js";

export class CategoryService {
  constructor(private readonly uow: UnitOfWork) {}

  list(userId: number) {
    return this.uow.repos.categories.list(userId);
  }

  create(userId: number, data: CategoryDraft) {
    return this.uow.repos.categories.create(userId, data);
  }

  async update(userId: number, id: number, patch: Partial<CategoryDraft>) {
    const c = await this.uow.repos.categories.update(userId, id, patch);
    if (!c) throw notFound("Categoria não encontrada");
    return c;
  }

  async remove(userId: number, id: number) {
    if (!(await this.uow.repos.categories.remove(userId, id))) throw notFound("Categoria não encontrada");
  }
}
