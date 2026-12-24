import type { Metadata } from "next";
import { Suspense } from "react";
import { FilmCardGhosts, GRID } from "@/components/film/film-card";
import { MissingKey } from "@/components/notice";
import { Dusk } from "@/components/scene/dusk";
import { BrowseFilters } from "@/components/screens/browse-filters";
import { FilmGrid } from "@/components/screens/film-grid";
import { readFilters, writeFilters, type Filters } from "@/lib/catalogue";
import { count } from "@/lib/format";
import { findFilms, MissingKeyError } from "@/lib/tmdb";
import type { FilmPage } from "@/lib/types";

export const metadata: Metadata = {
  title: "Browse films",
  description: "Search every film, or only what is streaming in Ireland, with IMDb and Rotten Tomatoes scores.",
};

async function Results({ filters }: { filters: Filters }) {
  let first: FilmPage;
  try {
    first = await findFilms(filters);
  } catch (error) {
    if (error instanceof MissingKeyError) return <MissingKey />;
    throw error;
  }
  if (!first.films.length) {
    return (
      <div className="py-16">
        <h2 className="text-[24px] leading-8 font-medium">No films match that</h2>
        <p className="mt-2 text-linen">
          {filters.service ? "It may not be streaming there. Try All films" : "Check the spelling, or take a filter off"}
        </p>
      </div>
    );
  }
  return (
    <>
      {!filters.q && <p className="numeric mb-5 text-[14px] text-ash">{count(first.totalResults)} films</p>}
      <FilmGrid first={first} query={writeFilters(filters)} />
    </>
  );
}

export default async function BrowsePage({ searchParams }: PageProps<"/browse">) {
  const params = await searchParams;
  const filters = readFilters((key) => {
    const value = params[key];
    return Array.isArray(value) ? value[0] : value;
  });
  return (
    <div className="mx-auto max-w-[1360px] px-4 lg:px-8">
      <Dusk />
      <h1 className="sr-only">Browse films</h1>
      <BrowseFilters filters={filters} />
      <Suspense
        key={writeFilters(filters)}
        fallback={
          <div className={GRID}>
            <FilmCardGhosts />
          </div>
        }
      >
        <Results filters={filters} />
      </Suspense>
    </div>
  );
}
