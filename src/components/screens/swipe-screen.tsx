"use client";

import { Info, RotateCw, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { MOODS, NETFLIX, SERVICES, type Filters } from "@/lib/catalogue";
import { forget, forgetTossed, keep, markSeen, toss, useHydrated, useMemory } from "@/lib/store";
import type { Film, FilmPage } from "@/lib/types";
import { Deck, type Choice } from "../deck/deck";
import { useDeck } from "../deck/use-deck";
import { FilmFacts } from "../film/film-facts";
import { ScoreBoard } from "../film/scores";
import { ServiceLogo } from "../film/services";
import { TrailerButton } from "../film/trailer-button";
import { Campfire } from "../scene/campfire";
import { Button, buttonStyle } from "../ui/button";
import { Sheet } from "../ui/sheet";
import { NightFilters } from "./night-filters";

/** The film on top of the deck, told properly. */
export function FilmStory({ film }: { film: Film }) {
  return (
    <div key={film.id} className="settle-in">
      <h2 className="text-[34px] leading-[38px] font-medium tracking-[-0.01em]">{film.title}</h2>
      <FilmFacts film={film} genres className="mt-2" />
      <ScoreBoard scores={film.scores} className="mt-6" />
      <p className="story mt-6 line-clamp-6 text-linen">{film.overview || "No description yet."}</p>
      <div className="mt-6 flex items-center gap-2 text-[14px] text-linen">
        {film.services.slice(0, 5).map((s) => (
          <ServiceLogo key={s.id} service={s} size={28} />
        ))}
        {film.services.length === 1 && film.services[0].name}
        {film.services.length === 0 && "Not on a subscription service in Ireland"}
      </div>
      <div className="mt-6 flex gap-2">
        <TrailerButton key={film.id} film={film} />
        <Link href={`/film/${film.id}`} className={buttonStyle({ look: "quiet" })}>
          Full details
        </Link>
      </div>
    </div>
  );
}

export function SwipeScreen({ first }: { first: FilmPage }) {
  const [filters, setFilters] = useState<Filters>({ service: NETFLIX });
  const [past, setPast] = useState<Film[]>([]);
  const { kept, tossed } = useMemory();
  const ready = useHydrated();
  const deck = useDeck(filters, first);
  const top = ready ? deck.films[0] : undefined;

  function choose(film: Film, choice: Choice) {
    ({ keep, toss, seen: markSeen })[choice](film);
    setPast((films) => [...films.slice(-30), film]);
  }

  function undo() {
    const film = past.at(-1);
    if (!film) return;
    forget(film.id);
    setPast((films) => films.slice(0, -1));
  }

  const service = SERVICES.find((s) => s.id === filters.service)?.name ?? "All films";
  const mood = MOODS.find((m) => m.id === filters.mood)?.name;

  const empty =
    !ready || deck.loading ? (
      <div className="waiting size-full rounded-card" aria-label="Dealing films" />
    ) : (
      <div className="flex size-full flex-col items-center justify-center gap-4 rounded-card border border-line bg-pine p-6 text-center">
        <p className="text-[20px] leading-7 font-medium">
          {deck.failed ? "The films didn't load" : "You've been through the lot"}
        </p>
        <p className="text-linen">
          {deck.failed ? "Check your connection and try again" : "Try a different mood, or give the tossed ones another go"}
        </p>
        {deck.failed ? (
          <Button onClick={deck.retry}>
            <RotateCw size={18} strokeWidth={1.5} /> Try again
          </Button>
        ) : (
          tossed.length > 0 && <Button onClick={forgetTossed}>Bring back {tossed.length} tossed</Button>
        )}
      </div>
    );

  return (
    <div className="mx-auto grid max-w-[1360px] px-4 lg:min-h-[calc(100svh-72px)] lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)_minmax(0,320px)] lg:px-8">
      <aside className="hidden pt-6 lg:block">
        <h1 className="mb-6 text-[28px] leading-8 font-medium tracking-[-0.01em]">What kind of night is it?</h1>
        <NightFilters filters={filters} onChange={setFilters} />
      </aside>

      <section className="relative flex min-h-[calc(100svh-136px)] flex-col items-center pt-2 lg:min-h-0 lg:pt-4" aria-label="Film deck">
        <div className="mb-4 flex w-full max-w-[372px] items-center gap-2 lg:hidden">
          <h1 className="mr-auto truncate text-[16px] font-medium">{[service, mood].filter(Boolean).join(", ")}</h1>
          {top && (
            <Sheet
              title="About this film"
              trigger={
                <Button size="small">
                  <Info size={16} strokeWidth={1.5} /> About
                </Button>
              }
            >
              <FilmStory film={top} />
            </Sheet>
          )}
          <Sheet
            title="What kind of night is it?"
            trigger={
              <Button size="small">
                <SlidersHorizontal size={16} strokeWidth={1.5} /> Change
              </Button>
            }
          >
            <NightFilters filters={filters} onChange={setFilters} />
          </Sheet>
        </div>
        <div className="relative z-10">
          <Deck
            films={ready ? deck.films : []}
            onChoose={choose}
            onUndo={past.length ? undo : undefined}
            empty={empty}
          />
        </div>
        <div id="campfire" className="absolute bottom-2 left-1/2 -translate-x-1/2 max-lg:scale-75 max-lg:origin-bottom">
          <Campfire kept={ready ? kept.length : 0} />
        </div>
      </section>

      <aside className="hidden pt-6 lg:block" aria-live="polite">
        {top && <FilmStory film={top} />}
      </aside>
    </div>
  );
}
