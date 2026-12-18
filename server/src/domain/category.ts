export interface Category {
  id: number;
  name: string;
  color: string;
  icon: string;
  position: number;
}
export type CategoryDraft = Pick<Category, "name" | "color" | "icon">;

export const DEFAULT_CATEGORIES: CategoryDraft[] = [
  { name: "Espiritual", color: "#9C8CFF", icon: "✝" },
  { name: "Leitura", color: "#5CC8B8", icon: "📖" },
  { name: "Trabalho", color: "#5B9BFF", icon: "💼" },
  { name: "Refeição", color: "#7BCB7B", icon: "🍽" },
  { name: "Música", color: "#E88BD0", icon: "🎻" },
  { name: "Treino", color: "#FF7B6B", icon: "🏋" },
  { name: "Projetos", color: "#F2B84B", icon: "🚀" },
  { name: "Descanso", color: "#9AA3B5", icon: "☾" },
];
