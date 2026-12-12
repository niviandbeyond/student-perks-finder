import type { CategoryId } from "@/lib/categories";

// Category tags, coloured like the CampusConnect feature tiles. Full class strings for Tailwind.
export const CATEGORY_BG: Record<CategoryId, string> = {
  transport: "bg-sky",
  food: "bg-sun",
  tech: "bg-grape",
  study: "bg-teal",
  health: "bg-pink text-white",
  money: "bg-lemon",
  work: "bg-green",
};
