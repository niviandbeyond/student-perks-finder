"use client";

import { useCallback, useSyncExternalStore } from "react";

// Small localStorage-backed stores. Everything stays in this browser; nothing is sent anywhere.
const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string | null; value: unknown }>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

function readJson<T>(key: string, parse: (v: unknown) => T, fallback: T): T {
  const raw = localStorage.getItem(key);
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  let value = fallback;
  try {
    value = raw === null ? fallback : parse(JSON.parse(raw));
  } catch {}
  cache.set(key, { raw, value });
  return value;
}

function write(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
  listeners.forEach((l) => l());
}

const EMPTY: string[] = [];
// Storage is user-editable: keep only short string ids.
const idList = (v: unknown) =>
  Array.isArray(v)
    ? v.filter((x): x is string => typeof x === "string" && x.length <= 80)
    : EMPTY;

/** A set of perk ids (saved, done…) persisted under `key`. */
export function useIdSet(key: string) {
  const ids = useSyncExternalStore(
    subscribe,
    () => readJson(key, idList, EMPTY),
    () => EMPTY,
  );
  const toggle = useCallback(
    (id: string) => {
      const now = readJson(key, idList, EMPTY);
      write(key, now.includes(id) ? now.filter((x) => x !== id) : [...now, id]);
    },
    [key],
  );
  return [ids, toggle] as const;
}

/** One remembered choice from a fixed list. */
export function useChoice<T extends string>(
  key: string,
  options: readonly T[],
  fallback: T,
) {
  const parse = (v: unknown) =>
    options.includes(v as T) ? (v as T) : fallback;
  const value = useSyncExternalStore(
    subscribe,
    () => readJson(key, parse, fallback),
    () => fallback,
  );
  const set = useCallback((v: T) => write(key, v), [key]);
  return [value, set] as const;
}
