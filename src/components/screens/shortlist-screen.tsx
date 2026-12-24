"use client";

import Link from "next/link";
import { useState } from "react";
import { forgetTossed, useHydrated, useMemory } from "@/lib/store";
import type { Film } from "@/lib/types";
import { FilmCard, FilmCardGhosts, GRID } from "../film/film-card";
import { FirePick } from "../film/fire-pick";
import { Button, buttonStyle } from "../ui/button";
import { SelectField } from "../ui/select-field";

const ORDERS = [
  { id: "added", name: "Last added" },
  { id: "imdb", name: "Best on IMDb" },
  { id: "rt", name: "Best on Rotten Tomatoes" },
  { id: "short", name: "Shortest first" },
] as const;

type Order = (typeof ORDERS)[number]["id"];

const COMPARE: Record<Order, (a: Film, b: Film) => number> = {
  added: () => 0,
  imdb: (a, b) => (b.scores.imdb ?? 0) - (a.scores.imdb ?? 0),
  rt: (a, b) => (b.scores.rt ?? -1) - (a.scores.rt ?? -1),
  short: (a, b) => (a.runtime ?? Infinity) - (b.runtime ?? Infinity),
};

export function ShortlistScreen() {
  const { kept, tossed, seen } = useMemory();
  const ready = useHydrated();
  const [order, setOrder] = useState<Order>("added");
  const films = [...kept].sort(COMPARE[order]);

  if (!ready) {
    return (
      <div className={`${GRID} mt-24`}>
        <FilmCardGhosts count={6} />
      </div>
    );
  }

  if (!films.length) {
    return (
      <div className="max-w-[460px] pt-16 pb-24">
        <h1 className="text-[34px] leading-10 font-medium tracking-[-0.01em]">Nothing on the shortlist yet</h1>
        <p className="mt-3 text-linen">Every film you keep lands here, and puts another log on the fire.</p>
        <Link href="/" className={`${buttonStyle({ look: "ember" })} mt-6`}>
          Start swiping
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4 pt-6 pb-8 lg:pt-10">
        <h1 className="text-[34px] leading-10 font-medium tracking-[-0.01em]">
          {films.length === 1 ? "One film on the shortlist" : `${films.length} films on the shortlist`}
        </h1>
        <div className="flex gap-2">
          <SelectField
            label="Order"
            value={order}
            options={ORDERS}
            onChange={(next) => setOrder(next ?? "added")}
            className="h-11"
          />
          {films.length > 1 && <FirePick films={films} />}
        </div>
      </div>
      <div className={GRID}>
        {films.map((film, i) => (
          <FilmCard key={film.id} film={film} eager={i < 6} />
        ))}
      </div>
      {tossed.length + seen.length > 0 && (
        <p className="mt-16 flex flex-wrap items-center gap-3 text-[14px] text-ash">
          {tossed.length} tossed, {seen.length} already seen
          {tossed.length > 0 && (
            <Button size="small" onClick={forgetTossed}>
              Bring back the tossed ones
            </Button>
          )}
        </p>
      )}
    </>
  );
}
