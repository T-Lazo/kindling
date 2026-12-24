"use client";

import { Flame, Plus } from "lucide-react";
import { cn } from "@/lib/cn";
import { stoke } from "@/lib/fire";
import { play } from "@/lib/sound";
import { forget, keep, useMemory } from "@/lib/store";
import type { Film } from "@/lib/types";
import { Button } from "../ui/button";

function useKeep(film: Film) {
  const { kept, sound } = useMemory();
  const isKept = kept.some((f) => f.id === film.id);
  const toggle = () => {
    if (isKept) return forget(film.id);
    keep(film);
    stoke(0.5);
    void play("keep", sound);
  };
  return { isKept, toggle };
}

export function KeepButton({ film, className }: { film: Film; className?: string }) {
  const { isKept, toggle } = useKeep(film);
  return (
    <Button look={isKept ? "plain" : "ember"} onClick={toggle} aria-pressed={isKept} className={className}>
      {isKept ? <Flame size={18} strokeWidth={1.5} className="text-ember" /> : <Plus size={18} strokeWidth={1.75} />}
      {isKept ? "On your shortlist" : "Add to shortlist"}
    </Button>
  );
}

/** The small version that sits on a poster. */
export function KeepCorner({ film, className }: { film: Film; className?: string }) {
  const { isKept, toggle } = useKeep(film);
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={isKept}
      aria-label={isKept ? `Remove ${film.title} from the shortlist` : `Add ${film.title} to the shortlist`}
      className={cn(
        "flex size-9 items-center justify-center rounded-control border transition-[background-color,color,opacity,transform] duration-150 ease-settle active:scale-[0.94]",
        isKept
          ? "border-transparent bg-ember text-coal"
          : "border-line bg-night/85 text-cream hover:bg-moss lg:opacity-0 lg:group-focus-within:opacity-100 lg:group-hover:opacity-100",
        className,
      )}
    >
      {isKept ? <Flame size={18} strokeWidth={1.75} /> : <Plus size={18} strokeWidth={1.75} />}
    </button>
  );
}
