// Single source of truth: the Zod enum, tab labels and display order all derive from this.
export const CATEGORIES = [
  { id: "transport", label: "Transport" },
  { id: "food", label: "Food" },
  { id: "tech", label: "Laptops & Tech" },
  { id: "study", label: "Library & Study" },
  { id: "health", label: "Health & Wellbeing" },
  { id: "money", label: "Money & Admin" },
  { id: "work", label: "Work & Careers" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export const CATEGORY_IDS = CATEGORIES.map((c) => c.id) as [
  CategoryId,
  ...CategoryId[],
];

export function getCategoryLabel(id: CategoryId): string {
  return CATEGORIES.find((c) => c.id === id)!.label;
}
