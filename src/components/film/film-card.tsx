import Link from "next/link";
import type { Film } from "@/lib/types";
import { FilmFacts } from "./film-facts";
import { KeepCorner } from "./keep-button";
import { Poster } from "./poster";
import { ScoreLine } from "./scores";
import { ServiceLogos } from "./services";

export const GRID = "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6";
const SIZES = "(min-width: 1280px) 200px, (min-width: 1024px) 19vw, (min-width: 640px) 30vw, 46vw";

export function FilmCard({ film, eager }: { film: Film; eager?: boolean }) {
  return (
    <article className="group relative">
      <Link href={`/film/${film.id}`} className="block rounded-card">
        <Poster
          path={film.poster}
          title={film.title}
          sizes={SIZES}
          loading={eager ? "eager" : "lazy"}
          className="outline outline-1 -outline-offset-1 outline-line transition-[filter] duration-200 group-hover:brightness-110"
        />
        <h3 className="mt-3 line-clamp-2 text-[16px] leading-5 font-medium">{film.title}</h3>
        <FilmFacts film={film} className="mt-1 text-[13px]" />
        <ScoreLine scores={film.scores} className="mt-2" />
        <ServiceLogos services={film.services} className="mt-2" />
      </Link>
      <KeepCorner film={film} className="absolute top-2 right-2" />
    </article>
  );
}

export function FilmCardGhosts({ count = 12 }: { count?: number }) {
  return Array.from({ length: count }, (_, i) => (
    <div key={i} aria-hidden>
      <div className="waiting aspect-2/3 rounded-card" />
      <div className="waiting mt-3 h-5 w-3/4 rounded-tag" />
      <div className="waiting mt-2 h-4 w-1/2 rounded-tag" />
    </div>
  ));
}
