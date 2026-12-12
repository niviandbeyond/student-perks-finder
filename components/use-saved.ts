"use client";

import { useCallback, useSyncExternalStore } from "react";

// Small localStorage-backed store (remembers the domestic/international choice). Everything stays in this browser; nothing is sent anywhere.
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
