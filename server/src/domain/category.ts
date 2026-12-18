export interface Category {
  id: number;
  name: string;
  color: string;
  icon: string;
  position: number;
}
export type CategoryDraft = Pick<Category, "name" | "color" | "icon">;

/** icon = nome de um ícone da biblioteca do app (ex.: "book"). */
export const DEFAULT_CATEGORIES: CategoryDraft[] = [
  { name: "Espiritual", color: "#8B7CF6", icon: "cross" },
  { name: "Leitura", color: "#2BB3A3", icon: "book" },
  { name: "Trabalho", color: "#4C8DF6", icon: "briefcase" },
  { name: "Refeição", color: "#5DBB63", icon: "meal" },
  { name: "Música", color: "#E36FC0", icon: "music" },
  { name: "Treino", color: "#F2694F", icon: "barbell" },
  { name: "Projetos", color: "#E8A31A", icon: "rocket" },
  { name: "Descanso", color: "#8A94A8", icon: "moon" },
];
