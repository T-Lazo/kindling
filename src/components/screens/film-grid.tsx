"use client";

import { useEffect, useRef, useState } from "react";
import type { FilmPage } from "@/lib/types";
import { fetchFilms } from "../deck/use-deck";
import { FilmCard, FilmCardGhosts, GRID } from "../film/film-card";
import { Button } from "../ui/button";

/** Loads the next page as the end comes into view. */
export function FilmGrid({ first, query }: { first: FilmPage; query: string }) {
  const [films, setFilms] = useState(first.films);
  const [page, setPage] = useState(first.page);
  const [status, setStatus] = useState<"idle" | "loading" | "failed">("idle");
  const end = useRef<HTMLDivElement>(null);
  const more = page < first.totalPages;

  useEffect(() => {
    if (!more || status !== "idle") return;
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setStatus("loading");
        fetchFilms(query, page + 1)
          .then((next) => {
            setFilms((old) => {
              const known = new Set(old.map((f) => f.id));
              return [...old, ...next.films.filter((f) => !known.has(f.id))];
            });
            setPage(next.page);
            setStatus("idle");
          })
          .catch(() => setStatus("failed"));
      },
      { rootMargin: "800px" },
    );
    watcher.observe(end.current!);
    return () => watcher.disconnect();
  }, [more, status, page, query]);

  return (
    <>
      <div className={GRID}>
        {films.map((film, i) => (
          <FilmCard key={film.id} film={film} eager={i < 6} />
        ))}
        {status === "loading" && <FilmCardGhosts count={6} />}
      </div>
      <div ref={end} className="flex h-20 items-end justify-center">
        {status === "failed" && <Button onClick={() => setStatus("idle")}>Those didn&rsquo;t load. Try again</Button>}
      </div>
    </>
  );
}
