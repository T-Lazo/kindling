"use client";

import { useEffect, useMemo, useState } from "react";
import { writeFilters, type Filters } from "@/lib/catalogue";
import { useMemory } from "@/lib/store";
import type { Film, FilmPage } from "@/lib/types";

type Pile = { query: string; films: Film[]; page: number; totalPages: number; failed: boolean };

const LOW = 6;

export async function fetchFilms(query: string, page: number): Promise<FilmPage> {
  const response = await fetch(`/api/films?${query}${query && "&"}page=${page}`);
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}

/** Keeps the deck topped up with films that haven't been swiped yet. */
export function useDeck(filters: Filters, first: FilmPage) {
  const { kept, tossed, seen } = useMemory();
  const query = writeFilters(filters);
  const [pile, setPile] = useState<Pile>(() => ({ query, ...first, failed: false }));
  const current = pile.query === query;

  const films = useMemo(() => {
    if (!current) return [];
    const gone = new Set([...kept.map((f) => f.id), ...tossed, ...seen]);
    return pile.films.filter((f) => !gone.has(f.id));
  }, [current, pile.films, kept, tossed, seen]);

  const more = !current || pile.page < pile.totalPages;
  const next = current ? pile.page + 1 : 1;
  const wanted = more && !(current && pile.failed) && films.length < LOW;

  useEffect(() => {
    if (!wanted) return;
    let stale = false;
    fetchFilms(query, next)
      .then((result) => {
        if (stale) return;
        setPile((old) => {
          const before = old.query === query ? old.films : [];
          const known = new Set(before.map((f) => f.id));
          return { query, ...result, films: [...before, ...result.films.filter((f) => !known.has(f.id))], failed: false };
        });
      })
      .catch(() => {
        if (!stale) setPile((old) => ({ ...(old.query === query ? old : { films: [], page: 0, totalPages: 1 }), query, failed: true }));
      });
    return () => {
      stale = true;
    };
  }, [wanted, query, next]);

  return {
    films,
    loading: wanted && films.length === 0,
    failed: current && pile.failed,
    retry: () => setPile((old) => ({ ...old, failed: false })),
  };
}
