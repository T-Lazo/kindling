"use client";

import Link from "next/link";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { stoke } from "@/lib/fire";
import { play } from "@/lib/sound";
import { useMemory } from "@/lib/store";
import type { Film } from "@/lib/types";
import { Campfire } from "../scene/campfire";
import { Button, buttonStyle } from "../ui/button";
import { Sheet } from "../ui/sheet";
import { FilmFacts } from "./film-facts";
import { Poster } from "./poster";
import { ScoreLine } from "./scores";
import { ServiceLogos } from "./services";

const STEPS = 20;

/** Settles it: flicks through the films, slowing down, and lands on one at random. */
export function FirePick({ films, className }: { films: Film[]; className?: string }) {
  const { sound } = useMemory();
  const still = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(0);
  const [settled, setSettled] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  function pick() {
    clearTimeout(timer.current);
    const winner = Math.floor(Math.random() * films.length);
    setOpen(true);
    setSettled(false);
    void play("build", sound);
    let left = still ? 0 : STEPS;
    const flick = () => {
      setShown((((winner - left) % films.length) + films.length) % films.length);
      if (left === 0) {
        setSettled(true);
        stoke(1.2);
        void play("reveal", sound);
        return;
      }
      left--;
      timer.current = setTimeout(flick, 55 + (1 - left / STEPS) ** 3 * 380);
    };
    flick();
  }

  const film = films[shown];
  if (!film) return null;

  return (
    <>
      <Button look="ember" onClick={pick} className={className}>
        Let the fire pick
      </Button>
      <Sheet
        title={settled ? "The fire has spoken" : "Asking the fire"}
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) clearTimeout(timer.current);
        }}
      >
        <div className="relative flex min-h-[560px] flex-col items-center overflow-hidden rounded-card bg-night px-4 pt-6">
          <div className="relative z-10 w-[156px]">
            <Poster
              path={film.poster}
              title={film.title}
              sizes="156px"
              className={cn("shadow-lifted transition-transform duration-300 ease-settle", settled ? "scale-100" : "scale-[0.94]")}
            />
          </div>
          <div className={cn("relative z-10 mt-4 h-[104px] text-center transition-opacity duration-300", !settled && "opacity-0")}>
            <p className="line-clamp-1 text-[20px] leading-7 font-medium">{film.title}</p>
            <FilmFacts film={film} />
            <div className="mt-2 flex items-center justify-center gap-4">
              <ScoreLine scores={film.scores} />
              <ServiceLogos services={film.services.slice(0, 3)} />
            </div>
          </div>
          <div className="absolute bottom-0 left-1/2 origin-bottom -translate-x-1/2 scale-[0.6]">
            <Campfire kept={films.length} />
          </div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button onClick={pick} disabled={!settled}>
            Pick again
          </Button>
          {settled ? (
            <Link href={`/film/${film.id}`} className={buttonStyle({ look: "ember" })}>
              That one
            </Link>
          ) : (
            <Button look="ember" disabled>
              That one
            </Button>
          )}
        </div>
      </Sheet>
    </>
  );
}
