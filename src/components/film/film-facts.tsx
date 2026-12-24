import { cn } from "@/lib/cn";
import { runtime } from "@/lib/format";
import type { Film } from "@/lib/types";

/** Year, length and certificate, then genres when there is room. */
export function FilmFacts({ film, genres, className }: { film: Film; genres?: boolean; className?: string }) {
  const facts = [film.year, runtime(film.runtime), film.cert, genres && film.genres.slice(0, 3).join(", ")];
  return (
    <p className={cn("numeric text-[14px] leading-5 text-linen", className)}>{facts.filter(Boolean).join(" · ")}</p>
  );
}
