"use client";

import { useSyncExternalStore } from "react";
import type { Film } from "./types";

/** Everything the site remembers. It stays in this browser: there are no accounts. */
type Memory = {
  kept: Film[];
  tossed: number[];
  seen: number[];
  sound: boolean;
};

const KEY = "kindling";
const EMPTY: Memory = { kept: [], tossed: [], seen: [], sound: false };

let memory: Memory | null = null;
const listeners = new Set<() => void>();

function read(): Memory {
  if (memory) return memory;
  try {
    memory = { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    memory = EMPTY;
  }
  return memory!;
}

function write(change: Partial<Memory>) {
  memory = { ...read(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(memory));
  } catch {
    // Storage is full or blocked. The session still works, it just won't be remembered.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const fromOtherTab = (event: StorageEvent) => {
    if (event.key !== KEY) return;
    memory = null;
    listener();
  };
  window.addEventListener("storage", fromOtherTab);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", fromOtherTab);
  };
}

export const useMemory = () => useSyncExternalStore(subscribe, read, () => EMPTY);

const nothing = () => () => {};
/** False while the server's HTML is being picked up, true from then on. */
export const useHydrated = () =>
  useSyncExternalStore(
    nothing,
    () => true,
    () => false,
  );

const without = (ids: number[], id: number) => ids.filter((other) => other !== id);

export function forget(id: number) {
  const { kept, tossed, seen } = read();
  write({ kept: kept.filter((f) => f.id !== id), tossed: without(tossed, id), seen: without(seen, id) });
}

export function keep(film: Film) {
  forget(film.id);
  write({ kept: [film, ...read().kept] });
}

export function toss(film: Film) {
  forget(film.id);
  write({ tossed: [...read().tossed, film.id] });
}

export function markSeen(film: Film) {
  forget(film.id);
  write({ seen: [...read().seen, film.id] });
}

/** Puts every tossed film back in the deck. */
export const forgetTossed = () => write({ tossed: [] });

export const setSound = (sound: boolean) => write({ sound });
