"use client";

import { Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  DECADES,
  GENRES,
  MOODS,
  NETFLIX,
  RATINGS,
  RUNTIMES,
  SERVICES,
  SORTS,
  writeFilters,
  type Filters,
} from "@/lib/catalogue";
import { cn } from "@/lib/cn";
import { Button } from "../ui/button";
import { SelectField } from "../ui/select-field";

/** Every filter lives in the address, so a search can be shared or found again with the back button. */
export function BrowseFilters({ filters }: { filters: Filters }) {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  const [text, setText] = useState(filters.q ?? "");
  const typing = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(typing.current), []);

  function go(next: Filters) {
    const query = writeFilters(next);
    startTransition(() => router.replace(query ? `/browse?${query}` : "/browse", { scroll: false }));
  }
  const change = (next: Partial<Filters>) => go({ ...filters, q: text.trim() || undefined, ...next });

  function search(value: string) {
    setText(value);
    clearTimeout(typing.current);
    typing.current = setTimeout(() => go({ ...filters, q: value.trim() || undefined }), 300);
  }

  const places = [
    { name: "All films", service: undefined },
    { name: "Netflix Ireland", service: NETFLIX },
  ];
  const elsewhere = SERVICES.filter((s) => s.id !== NETFLIX);
  const narrowed = Object.entries(filters).some(([key, value]) => value && key !== "q" && key !== "service" && key !== "sort");

  return (
    <div className="pt-6 pb-8 lg:pt-10">
      <div className="relative">
        <Search
          size={22}
          strokeWidth={1.5}
          className={cn("pointer-events-none absolute top-1/2 left-4 -translate-y-1/2", busy ? "text-ember" : "text-ash")}
        />
        <input
          type="search"
          value={text}
          onChange={(event) => search(event.target.value)}
          aria-label="Search films"
          placeholder="Search films"
          autoComplete="off"
          enterKeyHint="search"
          className="h-14 w-full rounded-card border border-line bg-pine pr-12 pl-13 text-[20px] placeholder:text-ash focus-visible:outline-offset-0 [&::-webkit-search-cancel-button]:hidden"
        />
        {text && (
          <Button
            look="quiet"
            size="icon"
            aria-label="Clear search"
            onClick={() => search("")}
            className="absolute top-1/2 right-2.5 -translate-y-1/2 active:-translate-y-1/2"
          >
            <X size={18} strokeWidth={1.5} />
          </Button>
        )}
      </div>

      <div className="mt-4 flex flex-col items-start gap-2 lg:flex-row lg:flex-wrap lg:items-center">
        <div
          className="flex h-10 gap-1 rounded-control border border-line bg-moss p-1 max-lg:w-full max-lg:*:flex-1 lg:mr-2"
          role="group"
          aria-label="Where to look"
        >
          {places.map((place) => (
            <button
              key={place.name}
              type="button"
              aria-pressed={filters.service === place.service}
              onClick={() => change({ service: place.service })}
              className="rounded-tag px-3 text-linen transition-colors duration-150 hover:text-cream aria-pressed:bg-cream aria-pressed:text-coal"
            >
              {place.name}
            </button>
          ))}
        </div>
        {/* One row to scroll sideways on phones, so the films stay on screen. */}
        <div className="-mx-4 flex max-w-[100vw] gap-2 self-stretch overflow-x-auto px-4 [scrollbar-width:none] *:shrink-0 lg:contents">
          <SelectField
            label="Other services"
            any="Other services"
            value={filters.service === NETFLIX ? undefined : filters.service}
            options={elsewhere}
            onChange={(service) => change({ service })}
          />
          <SelectField label="Genre" any="Any genre" value={filters.genre} options={GENRES} onChange={(genre) => change({ genre })} />
          <SelectField label="Mood" any="Any mood" value={filters.mood} options={MOODS} onChange={(mood) => change({ mood })} />
          <SelectField
            label="Decade"
            any="Any year"
            value={filters.decade}
            options={DECADES.map((d) => ({ id: d, name: `${d}s` }))}
            onChange={(decade) => change({ decade })}
          />
          <SelectField
            label="Length"
            any="Any length"
            value={filters.runtime}
            options={RUNTIMES}
            onChange={(runtime) => change({ runtime })}
          />
          <SelectField
            label="Rating"
            any="Any rating"
            value={filters.rating}
            options={RATINGS.map((r) => ({ id: r, name: `${r} and up` }))}
            onChange={(rating) => change({ rating })}
          />
          {narrowed && (
            <Button look="quiet" size="small" onClick={() => go({ q: filters.q, service: filters.service, sort: filters.sort })}>
              Clear filters
            </Button>
          )}
          {!filters.q && (
            <SelectField
              label="Sort by"
              value={filters.sort ?? "popular"}
              options={SORTS}
              onChange={(sort) => change({ sort: sort === "popular" ? undefined : sort })}
              className="lg:ml-auto"
            />
          )}
        </div>
      </div>
    </div>
  );
}
