"use client";

import { Eye, Flame, Heart, Undo2 } from "lucide-react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useEffectEvent, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/cn";
import { stoke } from "@/lib/fire";
import { play } from "@/lib/sound";
import { useMemory } from "@/lib/store";
import type { Film } from "@/lib/types";
import { FilmFacts } from "../film/film-facts";
import { Poster } from "../film/poster";
import { ScoreLine } from "../film/scores";
import { ServiceLogos } from "../film/services";
import { burnPoster } from "../scene/burn-layer";

export type Choice = "keep" | "toss" | "seen";

/** How far, in pixels, a card has to travel (or be heading) before it counts as a choice. */
const FAR_ENOUGH = 120;
const EASE = [0.22, 1, 0.36, 1] as const;

type CardHandle = { burn: () => void };

const leaving = (choice: Choice) =>
  ({
    keep: { x: 460, rotate: 12, opacity: 0, transition: { duration: 0.38, ease: EASE } },
    seen: { y: -420, opacity: 0, transition: { duration: 0.38, ease: EASE } },
    // The burn layer has already taken over drawing the poster.
    toss: { opacity: 0, transition: { duration: 0 } },
  })[choice];

function Card({
  film,
  depth,
  withSeen,
  onChoose,
  handle,
}: {
  film: Film;
  depth: number;
  withSeen: boolean;
  onChoose: (choice: Choice) => void;
  handle: Ref<CardHandle>;
}) {
  const paper = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useTransform(x, [-320, 320], [-13, 13]);
  const keeping = useTransform(x, [24, 110], [0, 1]);
  const tossing = useTransform(x, [-110, -24], [1, 0]);
  const seeing = useTransform([x, y], ([dx, dy]: number[]) =>
    withSeen && Math.abs(dx) < 70 ? Math.min(1, Math.max(0, (-dy - 40) / 80)) : 0,
  );

  useImperativeHandle(handle, () => ({
    burn() {
      const image = paper.current?.querySelector("img");
      if (!paper.current || !image?.complete || !image.naturalWidth) return stoke(0.8);
      const box = paper.current.getBoundingClientRect();
      burnPoster({
        image,
        x: box.left + box.width / 2,
        y: box.top + box.height / 2,
        width: paper.current.offsetWidth,
        height: paper.current.offsetHeight,
        turn: (rotate.get() * Math.PI) / 180,
      });
    },
  }));

  const label = "absolute top-4 rounded-tag px-3 py-1.5 text-[18px] leading-6 font-semibold";

  return (
    <motion.div
      className="absolute inset-0"
      style={{ zIndex: 10 - depth }}
      initial={{ opacity: 0, scale: 0.9, y: 30 }}
      animate={{ opacity: 1, scale: 1 - depth * 0.05, y: depth * 16, x: 0, rotate: 0 }}
      variants={{ leave: leaving }}
      exit="leave"
      transition={{ duration: 0.4, ease: EASE }}
      inert={depth > 0}
    >
      <motion.div
        ref={paper}
        drag={depth === 0}
        dragSnapToOrigin
        dragMomentum={false}
        style={{ x, y, rotate }}
        onDragEnd={(_, { offset, velocity }) => {
          const across = offset.x + velocity.x * 0.15;
          const up = -(offset.y + velocity.y * 0.15);
          if (across > FAR_ENOUGH) onChoose("keep");
          else if (across < -FAR_ENOUGH) onChoose("toss");
          else if (withSeen && up > FAR_ENOUGH) onChoose("seen");
        }}
        className={cn(
          "relative size-full touch-none overflow-hidden rounded-card shadow-lifted select-none",
          depth === 0 && "cursor-grab active:cursor-grabbing",
        )}
      >
        <Poster
          path={film.poster}
          title={film.title}
          sizes="(min-width: 1024px) 360px, 80vw"
          draggable={false}
          className="h-full"
        />
        <div className="absolute inset-0 rounded-card outline outline-1 -outline-offset-1 outline-line-strong" />
        <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-night via-night/85 to-transparent px-4 pt-20 pb-4 lg:hidden">
          <h2 className="line-clamp-2 text-[24px] leading-7 font-medium">{film.title}</h2>
          <FilmFacts film={film} className="mt-1" />
          <div className="mt-2 flex items-center justify-between gap-3">
            <ScoreLine scores={film.scores} />
            <ServiceLogos services={film.services.slice(0, 3)} />
          </div>
        </div>
        <motion.span style={{ opacity: keeping }} className={cn(label, "left-4 bg-cream text-coal")}>
          Keep
        </motion.span>
        <motion.span style={{ opacity: tossing }} className={cn(label, "right-4 bg-ember text-coal")}>
          Toss
        </motion.span>
        <motion.span
          style={{ opacity: seeing }}
          className={cn(label, "top-auto bottom-4 left-1/2 -translate-x-1/2 bg-night text-cream")}
        >
          Seen it
        </motion.span>
      </motion.div>
    </motion.div>
  );
}

function Control({
  label,
  hint,
  onClick,
  disabled,
  strong,
  children,
}: {
  label: string;
  hint: string;
  onClick: () => void;
  disabled?: boolean;
  strong?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={`${label} (${hint})`}
      className={cn(
        "flex h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-control text-[13px] leading-4 font-medium",
        "transition-[background-color,transform,opacity] duration-150 ease-settle active:scale-[0.96] disabled:pointer-events-none disabled:opacity-35",
        strong ? "bg-cream text-coal hover:bg-[#fffaf0]" : "text-linen hover:bg-fern hover:text-cream",
      )}
    >
      {children}
      {label}
    </button>
  );
}

/** A stack of films to swipe: right keeps, left tosses into the fire, up means already seen. */
export function Deck({
  films,
  onChoose,
  onUndo,
  withSeen = true,
  empty,
}: {
  films: Film[];
  onChoose: (film: Film, choice: Choice) => void;
  /** Leave out when there is nothing to undo. */
  onUndo?: () => void;
  withSeen?: boolean;
  empty: ReactNode;
}) {
  const { sound } = useMemory();
  const still = useReducedMotion();
  // Kept per film: a card that is leaving must not clear the one that took its place.
  const cards = useRef(new Map<number, CardHandle>());
  const [last, setLast] = useState<Choice>("keep");
  const top = films[0];

  function choose(choice: Choice) {
    if (!top) return;
    if (choice === "toss" && !still) cards.current.get(top.id)?.burn();
    if (choice === "keep") stoke(0.35);
    void play(choice === "seen" ? "tap" : choice, sound);
    setLast(choice);
    onChoose(top, choice);
  }

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    const target = event.target instanceof Element ? event.target : document.body;
    if (event.metaKey || event.ctrlKey || event.altKey || target.closest("input, textarea, [role=listbox], [role=dialog]")) {
      return;
    }
    const choices: Record<string, Choice> = { ArrowRight: "keep", ArrowLeft: "toss", ArrowUp: "seen" };
    const choice = choices[event.key];
    if (choice && (choice !== "seen" || withSeen)) {
      // Radio lists use the arrows too, and they come first.
      if (target.closest("[role=radiogroup]")) return;
      event.preventDefault();
      choose(choice);
    } else if (event.key.toLowerCase() === "z") onUndo?.();
  });

  useEffect(() => {
    const listen = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);

  const stack = films.slice(0, 3);

  return (
    <div className="flex flex-col items-center">
      <div className="relative aspect-2/3 h-[min(54svh,560px)] max-w-[82vw]">
        {!top && <div className="absolute inset-0">{empty}</div>}
        <AnimatePresence custom={last}>
          {stack
            .map((film, depth) => (
              <Card
                key={film.id}
                film={film}
                depth={depth}
                withSeen={withSeen}
                onChoose={choose}
                handle={(card) => {
                  if (card) cards.current.set(film.id, card);
                  else cards.current.delete(film.id);
                }}
              />
            ))
            .reverse()}
        </AnimatePresence>
      </div>
      <div className="relative z-20 mt-10 flex w-[min(88vw,372px)] gap-1 rounded-card border border-line bg-moss p-1 shadow-lifted">
        <Control label="Toss" hint="Left arrow" onClick={() => choose("toss")} disabled={!top}>
          <Flame size={20} strokeWidth={1.5} className="text-ember" />
        </Control>
        <Control label="Undo" hint="Z" onClick={() => onUndo?.()} disabled={!onUndo}>
          <Undo2 size={20} strokeWidth={1.5} />
        </Control>
        {withSeen && (
          <Control label="Seen it" hint="Up arrow" onClick={() => choose("seen")} disabled={!top}>
            <Eye size={20} strokeWidth={1.5} />
          </Control>
        )}
        <Control label="Keep" hint="Right arrow" onClick={() => choose("keep")} disabled={!top} strong>
          <Heart size={20} strokeWidth={1.75} />
        </Control>
      </div>
    </div>
  );
}
