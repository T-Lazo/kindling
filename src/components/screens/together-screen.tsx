"use client";

import { Copy, Link2 } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { packCamp, unpackCamp, type Camp } from "@/lib/camp";
import { NETFLIX, writeFilters, type Filters } from "@/lib/catalogue";
import { cn } from "@/lib/cn";
import { play } from "@/lib/sound";
import { keep, useHydrated, useMemory } from "@/lib/store";
import type { Film } from "@/lib/types";
import { Deck, type Choice } from "../deck/deck";
import { fetchFilms } from "../deck/use-deck";
import { FilmCard } from "../film/film-card";
import { FirePick } from "../film/fire-pick";
import { Campfire } from "../scene/campfire";
import { Dusk } from "../scene/dusk";
import { Button } from "../ui/button";
import { NightFilters } from "./night-filters";
import { FilmStory } from "./swipe-screen";

const SIZES = [8, 12, 20];
/** For anyone who skips the name boxes, so every line still reads well on both phones. */
const STAND_INS = ["Ember", "Ash"];

type Stage = "setup" | "invited" | "first" | "handover" | "second" | "reveal";
type Votes = [number[], number[]];

function shuffled<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

async function deal(filters: Filters, size: number, skip: number[]): Promise<Film[]> {
  const query = writeFilters(filters);
  const films = new Map<number, Film>();
  for (let page = 1, last = 1; page <= last && page <= 4; page++) {
    const result = await fetchFilms(query, page);
    last = result.totalPages;
    for (const film of result.films) if (!skip.includes(film.id)) films.set(film.id, film);
    // Two pages at least, so the same evening doesn't deal the same films.
    if (page >= 2 && films.size >= size) break;
  }
  return shuffled([...films.values()]).slice(0, size);
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="settle-in w-full max-w-[440px] rounded-panel border border-line bg-pine p-6 shadow-lifted">
      <h1 className="text-[28px] leading-9 font-medium tracking-[-0.01em]">{title}</h1>
      {children}
    </div>
  );
}

function NameField({
  label,
  standIn,
  value,
  onChange,
}: {
  label: string;
  standIn: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block flex-1">
      <span className="text-[14px] text-linen">{label}</span>
      <input
        value={value}
        placeholder={standIn}
        onChange={(event) => onChange(event.target.value)}
        maxLength={24}
        autoComplete="off"
        className="mt-1.5 h-11 w-full rounded-control border border-line bg-moss px-3 placeholder:text-ash"
      />
    </label>
  );
}

function Round({ camp }: { camp: Camp | null }) {
  const { seen, sound } = useMemory();
  const [stage, setStage] = useState<Stage>(camp ? "invited" : "setup");
  const [names, setNames] = useState<[string, string]>(camp?.names ?? ["", ""]);
  const [filters, setFilters] = useState<Filters>({ service: NETFLIX });
  const [size, setSize] = useState(12);
  const [films, setFilms] = useState<Film[]>([]);
  const [votes, setVotes] = useState<Votes>([camp?.kept ?? [], []]);
  const [turn, setTurn] = useState(0);
  const [busy, setBusy] = useState(false);

  // Otherwise a phone scrolled down while swiping opens the reveal below its headline.
  // The braces matter: scrollTo returns a promise in newer browsers, and React would call it as a cleanup.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [stage]);

  const who = stage === "second" ? 1 : 0;
  const called: [string, string] = [names[0].trim() || STAND_INS[0], names[1].trim() || STAND_INS[1]];
  const matches = films.filter((f) => votes[0].includes(f.id) && votes[1].includes(f.id));

  async function light() {
    setBusy(true);
    try {
      const dealt = await deal(filters, size, seen);
      if (dealt.length < 2) return void toast("Not enough films match that. Loosen the filters a little");
      setFilms(dealt);
      setVotes([[], []]);
      setTurn(0);
      setStage("first");
    } catch {
      toast("The films didn't load. Try again in a moment");
    } finally {
      setBusy(false);
    }
  }

  async function join() {
    setBusy(true);
    try {
      const response = await fetch(`/api/films?ids=${camp!.films.join(",")}`);
      const { films: found } = (await response.json()) as { films: Film[] };
      if (!found?.length) throw new Error("empty");
      setFilms(found);
      setTurn(0);
      setStage("second");
    } catch {
      toast("The films didn't load. Try again in a moment");
    } finally {
      setBusy(false);
    }
  }

  function choose(film: Film, choice: Choice) {
    const next: Votes = [[...votes[0]], [...votes[1]]];
    if (choice === "keep") next[who].push(film.id);
    setVotes(next);
    setTurn(turn + 1);
    if (turn + 1 < films.length) return;
    if (who === 0) return setStage("handover");
    setStage("reveal");
    if (films.some((f) => next[0].includes(f.id) && next[1].includes(f.id))) void play("reveal", sound);
  }

  function undo() {
    const film = films[turn - 1];
    const next: Votes = [[...votes[0]], [...votes[1]]];
    next[who] = next[who].filter((id) => id !== film.id);
    setVotes(next);
    setTurn(turn - 1);
  }

  async function share() {
    const packed = packCamp({ names: called, films: films.map((f) => f.id), kept: votes[0] });
    const url = `${location.origin}/together#camp=${packed}`;
    try {
      await navigator.clipboard.writeText(url);
      toast(`Link copied. Send it to ${called[1]}`);
    } catch {
      window.prompt("Copy this link", url);
    }
  }

  async function copyList() {
    const list = matches.map((f) => `${f.title} (${f.year})`).join("\n");
    try {
      await navigator.clipboard.writeText(`We both kept:\n${list}`);
      toast("List copied");
    } catch {
      window.prompt("Copy the list", list);
    }
  }

  if (stage === "reveal") {
    const alone = ([0, 1] as const).map((i) => films.filter((f) => votes[i].includes(f.id) && !matches.includes(f)));
    return (
      <div className="mx-auto max-w-[1360px] px-4 pt-6 lg:px-8 lg:pt-10">
        <Dusk />
        <div className="settle-in flex flex-wrap items-end justify-between gap-6">
          <div>
            <h1 className="text-[34px] leading-10 font-medium tracking-[-0.01em]">
              {matches.length === 0 && "Nothing in common this time"}
              {matches.length === 1 && "One film you both kept"}
              {matches.length > 1 && `${matches.length} films you both kept`}
            </h1>
            <p className="mt-2 text-linen">
              {matches.length ? `${called[0]} and ${called[1]}, out of ${films.length}` : "Deal again, or talk the other one into something below"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {matches.length > 0 && (
              <Button onClick={copyList}>
                <Copy size={18} strokeWidth={1.5} /> Copy the list
              </Button>
            )}
            {matches.length > 0 && (
              <Button
                onClick={() => {
                  matches.forEach(keep);
                  toast(matches.length === 1 ? "Added to your shortlist" : `${matches.length} films added to your shortlist`);
                }}
              >
                Add to shortlist
              </Button>
            )}
            {matches.length > 1 ? (
              <FirePick films={matches} />
            ) : (
              <Button look={matches.length ? "plain" : "ember"} onClick={() => setStage("setup")}>
                Deal again
              </Button>
            )}
          </div>
        </div>
        {matches.length > 0 && (
          <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
            {matches.map((f, i) => (
              <div key={f.id} className="settle-in" style={{ animationDelay: `${200 + Math.min(i, 8) * 110}ms` }}>
                <FilmCard film={f} eager />
              </div>
            ))}
          </div>
        )}
        {alone.map(
          (list, i) =>
            list.length > 0 && (
              <section key={i} className="mt-14">
                <h2 className="text-[20px] leading-7 font-medium">Only {called[i]} kept</h2>
                <div className="mt-4 grid grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-5 lg:grid-cols-8">
                  {list.map((f) => (
                    <FilmCard key={f.id} film={f} />
                  ))}
                </div>
              </section>
            ),
        )}
      </div>
    );
  }

  const swiping = stage === "first" || stage === "second";
  const rest = films.slice(turn);

  return (
    <div className="mx-auto grid max-w-[1360px] px-4 lg:min-h-[calc(100svh-72px)] lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)_minmax(0,320px)] lg:px-8">
      <aside className="hidden pt-6 lg:block">
        {swiping && (
          <div className="settle-in" key={stage}>
            <h1 className="text-[28px] leading-9 font-medium tracking-[-0.01em]">{called[who]}, you&rsquo;re up</h1>
            <p className="mt-2 text-linen">Keep anything you would happily watch tonight. {called[1 - who]} won&rsquo;t see your picks until the end.</p>
            <p className="numeric mt-6 text-[30px] leading-8 font-medium">{rest.length}</p>
            <p className="mt-1 text-[13px] text-ash">{rest.length === 1 ? "film to go" : "films to go"}</p>
          </div>
        )}
      </aside>
      <section
        className={cn(
          "relative flex min-h-[calc(100svh-136px)] flex-col items-center pt-2 lg:min-h-0 lg:pt-4",
          !swiping && "pb-[250px] lg:pt-6",
        )}
      >
        {swiping && (
          <>
            <p className="mb-4 flex w-full max-w-[372px] justify-between text-[16px] font-medium lg:hidden">
              <span>{called[who]}&rsquo;s turn</span>
              <span className="numeric text-linen">{rest.length} to go</span>
            </p>
            <div className="relative z-10">
              <Deck key={stage} films={rest} onChoose={choose} onUndo={turn ? undo : undefined} withSeen={false} empty={null} />
            </div>
          </>
        )}
        <div className="relative z-10 flex w-full justify-center">
          {stage === "setup" && (
            <Panel title="Swipe the same films, see what matches">
              <form
                className="mt-5 space-y-5"
                onSubmit={(event) => {
                  event.preventDefault();
                  void light();
                }}
              >
                <div className="flex gap-3">
                  <NameField label="First up" standIn={STAND_INS[0]} value={names[0]} onChange={(name) => setNames([name, names[1]])} />
                  <NameField label="Then" standIn={STAND_INS[1]} value={names[1]} onChange={(name) => setNames([names[0], name])} />
                </div>
                <NightFilters filters={filters} onChange={setFilters} compact />
                <fieldset className="flex items-center justify-between">
                  <legend className="float-left text-[14px] text-linen">Films each</legend>
                  <div className="flex gap-1 rounded-control border border-line bg-moss p-1">
                    {SIZES.map((n) => (
                      <button
                        key={n}
                        type="button"
                        aria-pressed={size === n}
                        onClick={() => setSize(n)}
                        className="numeric h-8 w-11 rounded-tag text-linen transition-colors duration-150 hover:text-cream aria-pressed:bg-cream aria-pressed:text-coal"
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <Button type="submit" look="ember" disabled={busy} className="w-full">
                  {busy ? "Dealing" : "Light the fire"}
                </Button>
              </form>
            </Panel>
          )}
          {stage === "handover" && (
            <Panel title={`Pass it to ${called[1]}`}>
              <p className="mt-2 text-linen">
                {called[0]} kept {votes[0].length} of {films.length}. Which ones stays a secret until you have both swiped.
              </p>
              <div className="mt-6 grid gap-2">
                <Button
                  look="ember"
                  onClick={() => {
                    setTurn(0);
                    setStage("second");
                  }}
                >
                  I&rsquo;m {called[1]}
                </Button>
                <Button onClick={share}>
                  <Link2 size={18} strokeWidth={1.5} /> Send a link instead
                </Button>
              </div>
            </Panel>
          )}
          {stage === "invited" && (
            <Panel title={`${called[0]} has swiped. Your turn`}>
              <p className="mt-2 text-linen">
                {films.length || camp?.films.length} films. Keep the ones you would watch, and you&rsquo;ll see where you agree at the end.
              </p>
              <Button look="ember" className="mt-6 w-full" onClick={join} disabled={busy}>
                {busy ? "Dealing" : "Pull up a chair"}
              </Button>
            </Panel>
          )}
        </div>
        <div id="campfire" className="absolute bottom-2 left-1/2 origin-bottom -translate-x-1/2 max-lg:scale-75">
          <Campfire kept={swiping ? votes[who].length : 3} />
        </div>
      </section>
      <aside className="hidden pt-6 lg:block">{swiping && rest[0] && <FilmStory film={rest[0]} />}</aside>
    </div>
  );
}

export function TogetherScreen() {
  // The invitation lives in the address bar, which only the browser can read.
  return useHydrated() ? <Round camp={unpackCamp(location.hash)} /> : null;
}
