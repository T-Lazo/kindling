import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { FilmCard } from "@/components/film/film-card";
import { FilmFacts } from "@/components/film/film-facts";
import { KeepButton } from "@/components/film/keep-button";
import { Poster } from "@/components/film/poster";
import { ScoreBoard } from "@/components/film/scores";
import { ServiceLogo } from "@/components/film/services";
import { TrailerButton } from "@/components/film/trailer-button";
import { Dusk } from "@/components/scene/dusk";
import { buttonStyle } from "@/components/ui/button";
import { NETFLIX } from "@/lib/catalogue";
import { image } from "@/lib/format";
import { filmDetails, similarFilms } from "@/lib/tmdb";
import type { Film, Service } from "@/lib/types";

const load = cache(async (id: string) => (/^\d{1,9}$/.test(id) ? filmDetails(Number(id)) : null));

export async function generateMetadata({ params }: PageProps<"/film/[id]">): Promise<Metadata> {
  const film = await load((await params).id);
  return film ? { title: `${film.title} (${film.year})`, description: film.overview } : { title: "Film not found" };
}

function Services({ title, services }: { title: string; services: Service[] }) {
  if (!services.length) return null;
  return (
    <div>
      <h3 className="text-[14px] text-ash">{title}</h3>
      <ul className="mt-2.5 space-y-2.5">
        {services.map((s) => (
          <li key={s.id} className="flex items-center gap-3">
            <ServiceLogo service={s} size={32} />
            {s.logo && s.name}
          </li>
        ))}
      </ul>
    </div>
  );
}

function verdict(services: Service[]): string {
  if (services.some((s) => s.id === NETFLIX)) return "On Netflix in Ireland";
  if (services.length) return `Not on Netflix here, but it's on ${services[0].name}`;
  return "Not on a subscription service in Ireland";
}

async function Similar({ id }: { id: number }) {
  const films = await similarFilms(id);
  if (!films.length) return null;
  return (
    <section className="mt-20">
      <h2 className="text-[24px] leading-8 font-medium">If you like the look of this</h2>
      <div className="mt-5 grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {films.map((f) => (
          <FilmCard key={f.id} film={f} />
        ))}
      </div>
    </section>
  );
}

export default async function FilmPage({ params }: PageProps<"/film/[id]">) {
  const details = await load((await params).id);
  if (!details) notFound();
  const { cast, directors, rentFrom, tagline, trailer, watchLink, ...film } = details;
  return (
    <>
      <Dusk />
      {film.backdrop && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image(film.backdrop, "w1280")}
          alt=""
          className="absolute inset-x-0 top-0 -z-10 h-[640px] w-full mask-b-from-20% object-cover object-top opacity-40"
        />
      )}
      <div className="mx-auto max-w-[1360px] px-4 lg:px-8">
        <div className="grid gap-8 pt-16 md:grid-cols-[260px_minmax(0,1fr)] lg:grid-cols-[320px_minmax(0,1fr)_260px] lg:gap-12 lg:pt-28">
          <Poster
            path={film.poster}
            title={film.title}
            sizes="(min-width: 1024px) 320px, 260px"
            className="shadow-lifted max-md:max-w-[200px]"
          />
          <div>
            <h1 className="text-[40px] leading-[44px] font-medium tracking-[-0.015em] lg:text-[56px] lg:leading-[58px]">
              {film.title}
            </h1>
            <FilmFacts film={film as Film} genres className="mt-3 text-[15px]" />
            <ScoreBoard scores={film.scores} className="mt-8" />
            {tagline && <p className="mt-8 text-[20px] leading-7">{tagline}</p>}
            <p className="story mt-4 max-w-[62ch] text-linen">{film.overview || "No description yet."}</p>
            <div className="mt-8 flex flex-wrap gap-2">
              <KeepButton film={film as Film} />
              {trailer && <TrailerButton film={film} trailer={trailer} />}
            </div>
            {directors.length > 0 && (
              <p className="mt-8 text-linen">
                <span className="text-ash">Directed by</span> {directors.join(", ")}
              </p>
            )}
          </div>
          <aside className="space-y-6 md:col-span-2 lg:col-span-1">
            <h2 className="text-[20px] leading-7 font-medium">{verdict(film.services)}</h2>
            <Services title="Included with" services={film.services} />
            <Services title="Rent from" services={rentFrom.slice(0, 4)} />
            {watchLink && (
              <a href={watchLink} target="_blank" rel="noreferrer" className={buttonStyle({ size: "small" })}>
                Watch options <ExternalLink size={16} strokeWidth={1.5} />
              </a>
            )}
          </aside>
        </div>

        {cast.length > 0 && (
          <section className="mt-20">
            <h2 className="text-[24px] leading-8 font-medium">Cast</h2>
            <ul className="mt-5 grid grid-cols-2 gap-x-5 gap-y-5 sm:grid-cols-4">
              {cast.map((person) => (
                <li key={person.id} className="flex items-center gap-3">
                  {person.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={image(person.photo, "w185")}
                      alt=""
                      loading="lazy"
                      className="size-14 shrink-0 rounded-control bg-moss object-cover"
                    />
                  ) : (
                    <span className="size-14 shrink-0 rounded-control bg-moss" />
                  )}
                  <span className="min-w-0">
                    <span className="line-clamp-2 leading-5 font-medium">{person.name}</span>
                    <span className="line-clamp-1 text-[13px] text-ash">{person.role}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <Suspense>
          <Similar id={film.id} />
        </Suspense>
      </div>
    </>
  );
}
