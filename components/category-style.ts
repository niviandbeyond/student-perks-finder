import type { CategoryId } from "@/lib/categories";

// Muted category colours, one dot each. Full class strings so Tailwind sees them at build time.
export const CATEGORY_DOT: Record<CategoryId, string> = {
  transport: "bg-sky-700",
  food: "bg-orange-600",
  tech: "bg-violet-700",
  study: "bg-emerald-700",
  health: "bg-rose-600",
  money: "bg-amber-600",
  work: "bg-teal-700",
};
