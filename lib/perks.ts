import type { CategoryId } from "./categories";
import type { Perk } from "./schema";

/** Lowercase, strip accents, collapse whitespace: "Café  MYKI" -> "cafe myki". */
export function normalizeText(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

export type PerkFilter = {
  query: string;
  category: CategoryId | "all";
  university: string | "all";
  /** "international" hides domestic-only perks and vice versa. */
  audience?: "everyone" | "domestic" | "international";
};

/** Every query word must appear somewhere in the perk's text (AND search). */
export function filterPerks(perks: Perk[], f: PerkFilter): Perk[] {
  const words = normalizeText(f.query).split(" ").filter(Boolean);
  return perks.filter((p) => {
    if (p.status === "ended") return false;
    if (
      f.audience &&
      f.audience !== "everyone" &&
      p.audience !== "everyone" &&
      p.audience !== f.audience
    )
      return false;
    if (f.category !== "all" && p.category !== f.category) return false;
    if (
      f.university !== "all" &&
      p.universities !== "all" &&
      !p.universities.includes(f.university)
    )
      return false;
    if (!words.length) return true;
    const haystack = normalizeText(
      [
        p.title,
        p.description,
        ...p.howToGet,
        ...p.whatToPrepare,
        ...p.watchOuts,
        p.sourceName,
      ].join(" "),
    );
    return words.every((w) => haystack.includes(w));
  });
}
