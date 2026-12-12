"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CATEGORIES, type CategoryId } from "@/lib/categories";
import { filterPerks, type PerkFilter } from "@/lib/perks";
import type { Perk } from "@/lib/schema";
import { CATEGORY_DOT } from "./category-style";
import { PerkCard } from "./PerkCard";
import { useSaved } from "./use-saved";

type Audience = NonNullable<PerkFilter["audience"]>;
type Props = {
  perks: Perk[];
  regionName: string;
  /** Set on a university page: its own perks get their own section. */
  university?: { id: string; shortName: string };
};

const AUDIENCES: { id: Audience; label: string }[] = [
  { id: "everyone", label: "Everyone" },
  { id: "domestic", label: "Domestic" },
  { id: "international", label: "International" },
];

// shortcut: filters live in component state, not the URL; mirror to ?q=&cat= when shareable filtered links are needed.
export function PerkExplorer({ perks, regionName, university }: Props) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryId | "all">("all");
  const [audience, setAudience] = useState<Audience>("everyone");
  const [savedOnly, setSavedOnly] = useState(false);
  const { saved, toggle } = useSaved();
  const searchRef = useRef<HTMLInputElement>(null);
  const searchId = useId();

  // "/" focuses search.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (
        e.key === "/" &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const savedSet = new Set(saved);
  const base = { query, audience, university: university?.id ?? "all" };
  const matching = filterPerks(perks, { ...base, category: "all" }).filter(
    (p) => !savedOnly || savedSet.has(p.id),
  );
  const shown =
    category === "all"
      ? matching
      : matching.filter((p) => p.category === category);
  const uniPerks = university
    ? shown.filter((p) => p.universities !== "all")
    : [];
  const generalPerks = shown.filter((p) => p.universities === "all");
  const savedCount = perks.filter((p) => savedSet.has(p.id)).length;
  const filtersActive =
    query || category !== "all" || audience !== "everyone" || savedOnly;

  const reset = () => {
    setQuery("");
    setCategory("all");
    setAudience("everyone");
    setSavedOnly(false);
  };

  const pill = (active: boolean) =>
    `inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
      active
        ? "border-ink bg-ink text-white"
        : "border-line bg-surface text-ink hover:border-ink/40"
    }`;

  const grid = (list: Perk[]) => (
    <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((p) => (
        <PerkCard
          key={p.id}
          perk={p}
          saved={savedSet.has(p.id)}
          onToggleSave={toggle}
        />
      ))}
    </div>
  );

  return (
    <div>
      {/* Toolbar */}
      <div className="border-line bg-paper/95 sticky top-0 z-20 -mx-5 border-b px-5 py-4 backdrop-blur">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <label htmlFor={searchId} className="sr-only">
              Search perks
            </label>
            <svg
              aria-hidden
              viewBox="0 0 20 20"
              className="text-ink-faint pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="9" cy="9" r="6" />
              <path d="m14 14 3 3" strokeLinecap="round" />
            </svg>
            <input
              ref={searchRef}
              id={searchId}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search perks, e.g. myki, counselling"
              className="border-line bg-surface text-ink placeholder:text-ink-faint focus:border-ink/40 focus:outline-accent/25 h-11 w-full rounded-full border pr-4 pl-11 text-[15px] focus:outline-2 focus:outline-offset-0"
            />
          </div>

          <div className="flex items-center gap-3">
            <div
              role="radiogroup"
              aria-label="I'm a"
              className="border-line bg-surface flex rounded-full border p-1"
            >
              {AUDIENCES.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  role="radio"
                  aria-checked={audience === a.id}
                  onClick={() => setAudience(a.id)}
                  className={`focus-visible:outline-accent min-h-9 rounded-full px-3 text-sm font-medium transition-colors focus-visible:outline-2 sm:px-4 ${
                    audience === a.id
                      ? "bg-accent text-white"
                      : "text-ink-soft hover:text-ink"
                  }`}
                >
                  {a.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              aria-pressed={savedOnly}
              onClick={() => setSavedOnly((s) => !s)}
              className={pill(savedOnly)}
            >
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                className="size-4"
                fill={savedOnly ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path
                  d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"
                  strokeLinejoin="round"
                />
              </svg>
              Saved{" "}
              <span className="tabular-nums opacity-70">{savedCount}</span>
            </button>
          </div>
        </div>

        <div
          role="group"
          aria-label="Category"
          className="-mx-5 mt-3 flex [scrollbar-width:none] gap-2 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:px-0"
        >
          <button
            type="button"
            aria-pressed={category === "all"}
            onClick={() => setCategory("all")}
            className={pill(category === "all")}
          >
            All{" "}
            <span className="tabular-nums opacity-70">{matching.length}</span>
          </button>
          {CATEGORIES.map((c) => {
            const n = matching.filter((p) => p.category === c.id).length;
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={category === c.id}
                onClick={() => setCategory(c.id)}
                className={pill(category === c.id)}
              >
                <span
                  aria-hidden
                  className={`size-2 rounded-full ${CATEGORY_DOT[c.id]}`}
                />
                {c.label} <span className="tabular-nums opacity-70">{n}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="text-ink-soft mt-6 flex min-h-6 items-center justify-between text-sm">
        <p aria-live="polite">
          {shown.length} {shown.length === 1 ? "perk" : "perks"}
          {audience !== "everyone" && ` for ${audience} students`}
        </p>
        {filtersActive && (
          <button
            type="button"
            onClick={reset}
            className="text-accent min-h-11 font-medium hover:underline"
          >
            Clear filters
          </button>
        )}
      </div>

      {!shown.length && (
        <div className="border-line mt-6 rounded-2xl border border-dashed px-6 py-14 text-center">
          <p className="text-ink font-serif text-2xl">Nothing matches yet</p>
          <p className="text-ink-soft mt-2">
            {savedOnly
              ? "You haven't saved any perks that match."
              : "Try fewer words or a different category."}
          </p>
          <button
            type="button"
            onClick={reset}
            className={`mt-6 ${pill(true)}`}
          >
            Clear filters
          </button>
        </div>
      )}

      {university && uniPerks.length > 0 && (
        <section aria-labelledby="uni-perks" className="mt-8">
          <h2
            id="uni-perks"
            className="text-ink font-serif text-2xl font-semibold sm:text-3xl"
          >
            Only at {university.shortName}
          </h2>
          <p className="text-ink-soft mt-1">
            Support and services run by your university and its student union.
          </p>
          {grid(uniPerks)}
        </section>
      )}

      {generalPerks.length > 0 && (
        <section
          aria-labelledby="general-perks"
          className={university && uniPerks.length ? "mt-16" : "mt-8"}
        >
          <h2
            id="general-perks"
            className="text-ink font-serif text-2xl font-semibold sm:text-3xl"
          >
            For every student in {regionName}
          </h2>
          <p className="text-ink-soft mt-1">
            Government support and offers you can get whichever uni you&apos;re
            at.
          </p>
          {grid(generalPerks)}
        </section>
      )}
    </div>
  );
}
