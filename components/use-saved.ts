"use client";

import { useCallback, useSyncExternalStore } from "react";

// Saved perk ids, saved in this browser only. Nothing is sent anywhere.
const KEY = "student-perks:saved";
const EMPTY: string[] = [];
const listeners = new Set<() => void>();
let cache: { raw: string | null; ids: string[] } = { raw: null, ids: EMPTY };

function read(): string[] {
  const raw = localStorage.getItem(KEY);
  if (raw === cache.raw) return cache.ids;
  let ids = EMPTY;
  try {
    const parsed: unknown = JSON.parse(raw ?? "[]");
    // Storage is user-editable: keep only short string ids.
    if (Array.isArray(parsed))
      ids = parsed.filter(
        (x): x is string => typeof x === "string" && x.length <= 80,
      );
  } catch {}
  cache = { raw, ids };
  return ids;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

export function useSaved() {
  const saved = useSyncExternalStore(subscribe, read, () => EMPTY);
  const toggle = useCallback((id: string) => {
    const now = read();
    const next = now.includes(id) ? now.filter((x) => x !== id) : [...now, id];
    localStorage.setItem(KEY, JSON.stringify(next));
    listeners.forEach((l) => l());
  }, []);
  return { saved, toggle };
}
