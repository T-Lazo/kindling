import "server-only";
import { GENRES, MOODS, SERVICES, type Filters } from "./catalogue";
import { imdbScore, tomatometers } from "./scores";
import type { Film, FilmDetails, FilmPage, Service } from "./types";

const API = "https://api.themoviedb.org/3";
const REGION = "IE";
const HOUR = 60 * 60;

export class MissingKeyError extends Error {
  constructor() {
    super("TMDB_KEY is not set");
  }
}

type RawProvider = { provider_id: number; provider_name: string; logo_path: string | null };
type RawListing = { id: number; title: string; poster_path: string | null; release_date?: string };
type RawPage = { page: number; total_pages: number; total_results: number; results: RawListing[] };
type RawFilm = RawListing & {
  imdb_id: string | null;
  overview: string;
  tagline: string;
  backdrop_path: string | null;
  runtime: number | null;
  vote_average: number;
  vote_count: number;
  genres: { id: number; name: string }[];
  "watch/providers": {
    results: Record<string, { link?: string; flatrate?: RawProvider[]; rent?: RawProvider[] } | undefined>;
  };
  release_dates: { results: { iso_3166_1: string; release_dates: { certification: string }[] }[] };
  credits?: {
    cast: { id: number; name: string; character: string; profile_path: string | null }[];
    crew: { id: number; name: string; job: string }[];
  };
  videos?: RawVideos;
  recommendations?: RawPage;
};

async function tmdb<T>(path: string, params: Record<string, string> = {}, revalidate = HOUR * 6): Promise<T> {
  const key = process.env.TMDB_KEY?.trim();
  if (!key) throw new MissingKeyError();
  const query = new URLSearchParams(params);
  const headers: Record<string, string> = { Accept: "application/json" };
  if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`;
  else query.set("api_key", key);
  const response = await fetch(`${API}${path}?${query}`, { headers, next: { revalidate } });
  if (!response.ok) throw new Error(`TMDB returned ${response.status} for ${path}`);
  return response.json() as Promise<T>;
}

const EXTRAS = "watch/providers,release_dates";

const rawFilm = (id: number) => tmdb<RawFilm>(`/movie/${id}`, { append_to_response: EXTRAS }, HOUR * 24);

/** Folds price tiers into their service and drops add-on channels, which cost extra. */
function mergeServices(providers: RawProvider[] = []): Service[] {
  const services = new Map<string, Service>();
  for (const p of providers) {
    if (/ Channel$|Kids$/i.test(p.provider_name.trim())) continue;
    const known = SERVICES.find((s) => s.id === p.provider_id);
    const base = p.provider_name
      .replace(/\s+(standard )?with ads$/i, "")
      .replace(/^Amazon Prime/, "Prime")
      .replace(/^(Paramount|Disney) Plus.*/, "$1+")
      .replace(/^Now TV.*/, "NOW")
      .trim();
    const service = known ?? SERVICES.find((s) => base.startsWith(s.name));
    const name = service?.name ?? base;
    if (!services.has(name)) services.set(name, { id: service?.id ?? p.provider_id, name, logo: p.logo_path });
  }
  return [...services.values()];
}

function certificate(raw: RawFilm): string | null {
  for (const country of [REGION, "GB"]) {
    const releases = raw.release_dates?.results.find((r) => r.iso_3166_1 === country)?.release_dates;
    const cert = releases?.find((r) => r.certification)?.certification;
    if (cert) return cert;
  }
  return null;
}

async function toFilms(raws: RawFilm[]): Promise<Film[]> {
  const tomatoes = tomatometers(raws.flatMap((r) => (r.imdb_id ? [r.imdb_id] : [])));
  return Promise.all(
    raws.map(async (raw) => {
      const [imdb, rt] = await Promise.all([imdbScore(raw.imdb_id), tomatoes]);
      const tomato = raw.imdb_id ? rt.get(raw.imdb_id) : undefined;
      return {
        id: raw.id,
        imdbId: raw.imdb_id,
        title: raw.title,
        year: raw.release_date ? Number(raw.release_date.slice(0, 4)) : null,
        overview: raw.overview,
        poster: raw.poster_path,
        backdrop: raw.backdrop_path,
        runtime: raw.runtime || null,
        genres: raw.genres.map((g) => GENRES.find((known) => known.id === g.id)?.name ?? g.name),
        cert: certificate(raw),
        scores: {
          imdb: imdb?.rating ?? null,
          imdbVotes: imdb?.votes ?? null,
          rt: tomato?.score ?? null,
          rtAsOf: tomato?.asOf ?? null,
          tmdb: raw.vote_count >= 20 ? Math.round(raw.vote_average * 10) / 10 : null,
        },
        services: mergeServices(raw["watch/providers"]?.results[REGION]?.flatrate),
      };
    }),
  );
}

/** Fills in listings with scores, runtime and Irish services. Films that fail to load are dropped. */
async function enrich(listings: RawListing[]): Promise<Film[]> {
  const settled = await Promise.allSettled(listings.filter((l) => l.poster_path).map((l) => rawFilm(l.id)));
  return toFilms(settled.flatMap((s) => (s.status === "fulfilled" ? [s.value] : [])));
}

export async function filmsByIds(ids: number[]): Promise<Film[]> {
  const settled = await Promise.allSettled(ids.map(rawFilm));
  return toFilms(settled.flatMap((s) => (s.status === "fulfilled" ? [s.value] : [])));
}

const today = () => new Date().toISOString().slice(0, 10);

function discoverParams(filters: Filters, page: number): Record<string, string> {
  const params: Record<string, string> = {
    include_adult: "false",
    language: "en-IE",
    page: String(page),
    "primary_release_date.lte": today(),
    // Without a floor, unknown films with a handful of votes crowd the list.
    "vote_count.gte": filters.sort === "rated" ? "500" : filters.service ? "40" : "200",
    sort_by: {
      popular: "popularity.desc",
      rated: "vote_average.desc",
      newest: "primary_release_date.desc",
      loved: "vote_count.desc",
    }[filters.sort ?? "popular"],
  };
  if (filters.service) {
    params.with_watch_providers =
      SERVICES.find((s) => s.id === filters.service)?.providers ?? String(filters.service);
    params.watch_region = REGION;
    params.with_watch_monetization_types = "flatrate";
  }
  if (filters.decade) {
    params["primary_release_date.gte"] = `${filters.decade}-01-01`;
    const end = `${filters.decade + 9}-12-31`;
    if (end < params["primary_release_date.lte"]) params["primary_release_date.lte"] = end;
  }
  if (filters.rating) params["vote_average.gte"] = String(filters.rating);
  Object.assign(params, MOODS.find((m) => m.id === filters.mood)?.params);
  if (filters.genre) {
    params.with_genres = params.with_genres ? `${params.with_genres},${filters.genre}` : String(filters.genre);
  }
  if (filters.runtime) {
    params["with_runtime.lte"] = String(filters.runtime);
    params["with_runtime.gte"] ??= "40";
  }
  return params;
}

/** TMDB's filters sometimes let through a film whose own details disagree, so the promises are re-checked. */
function keepsPromises(film: Film, filters: Filters): boolean {
  const limit = Math.min(
    filters.runtime ?? Infinity,
    Number(MOODS.find((m) => m.id === filters.mood)?.params["with_runtime.lte"] ?? Infinity),
  );
  return (
    (!filters.service || film.services.some((s) => s.id === filters.service)) &&
    (limit === Infinity || (film.runtime !== null && film.runtime <= limit))
  );
}

/** TMDB's search takes no filters, so the rest are applied to the page it returns. */
function matches(film: Film, filters: Filters): boolean {
  const mood = MOODS.find((m) => m.id === filters.mood);
  const genre = GENRES.find((g) => g.id === filters.genre)?.name;
  return (
    (!genre || film.genres.includes(genre)) &&
    (!filters.decade || (film.year !== null && Math.floor(film.year / 10) * 10 === filters.decade)) &&
    (!filters.rating || (film.scores.imdb ?? film.scores.tmdb ?? 0) >= filters.rating) &&
    (!mood?.params.with_genres ||
      mood.params.with_genres
        .split("|")
        .some((id) => film.genres.includes(GENRES.find((g) => g.id === Number(id))?.name ?? "")))
  );
}

async function onePage(filters: Filters, page: number): Promise<FilmPage> {
  const raw = filters.q
    ? await tmdb<RawPage>("/search/movie", {
        query: filters.q,
        page: String(page),
        include_adult: "false",
        language: "en-IE",
      })
    : await tmdb<RawPage>("/discover/movie", discoverParams(filters, page));
  const films = await enrich(raw.results);
  return {
    films: films.filter((f) => keepsPromises(f, filters) && (!filters.q || matches(f, filters))),
    page: raw.page,
    // TMDB refuses pages past 500.
    totalPages: Math.min(raw.total_pages, 500),
    totalResults: raw.total_results,
  };
}

export async function findFilms(filters: Filters, page = 1): Promise<FilmPage> {
  const result = await onePage(filters, page);
  // A filtered search can leave a page nearly empty, so look a little further before giving up.
  for (let extra = 0; filters.q && extra < 3 && result.films.length < 8 && result.page < result.totalPages; extra++) {
    const next = await onePage(filters, result.page + 1);
    result.films.push(...next.films);
    result.page = next.page;
  }
  return result;
}

type RawVideos = { results: { key: string; site: string; type: string; official: boolean }[] };

function pickTrailer(videos: RawVideos | undefined): string | null {
  const trailers = videos?.results.filter((v) => v.site === "YouTube" && v.type === "Trailer") ?? [];
  return (trailers.find((v) => v.official) ?? trailers[0])?.key ?? null;
}

export const trailerFor = async (id: number) => pickTrailer(await tmdb<RawVideos>(`/movie/${id}/videos`));

const rawDetails = (id: number) =>
  tmdb<RawFilm>(
    `/movie/${id}`,
    { append_to_response: `${EXTRAS},credits,videos,recommendations`, language: "en-IE" },
    HOUR * 24,
  );

export async function filmDetails(id: number): Promise<FilmDetails | null> {
  let raw: RawFilm;
  try {
    raw = await rawDetails(id);
  } catch (error) {
    if (error instanceof Error && error.message.includes(" 404 ")) return null;
    throw error;
  }
  const [film] = await toFilms([raw]);
  const irish = raw["watch/providers"]?.results[REGION];
  return {
    ...film,
    tagline: raw.tagline || null,
    trailer: pickTrailer(raw.videos),
    cast: (raw.credits?.cast ?? [])
      .slice(0, 8)
      .map((c) => ({ id: c.id, name: c.name, role: c.character, photo: c.profile_path })),
    directors: (raw.credits?.crew ?? []).filter((c) => c.job === "Director").map((c) => c.name),
    rentFrom: mergeServices(irish?.rent),
    watchLink: irish?.link ?? null,
  };
}

/** Kept apart from the details, because looking up eighteen more films takes longer than the film itself. */
export async function similarFilms(id: number): Promise<Film[]> {
  const { recommendations } = await rawDetails(id);
  const films = await enrich((recommendations?.results ?? []).slice(0, 18));
  // Things they can actually play go first.
  return films.sort((a, b) => Number(b.services.length > 0) - Number(a.services.length > 0)).slice(0, 12);
}
