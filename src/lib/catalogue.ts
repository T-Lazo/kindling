/** What people can filter by. Safe to import from client and server code. */

export const NETFLIX = 8;

/** Subscription services in Ireland. `providers` lists the TMDB ids when one service has several. */
export const SERVICES: readonly { id: number; name: string; providers?: string }[] = [
  { id: NETFLIX, name: "Netflix" },
  { id: 119, name: "Prime Video" },
  { id: 337, name: "Disney+" },
  { id: 1899, name: "HBO Max" },
  { id: 350, name: "Apple TV" },
  { id: 531, name: "Paramount+" },
  { id: 39, name: "NOW", providers: "39|591" },
  { id: 11, name: "MUBI" },
];

export const GENRES = [
  { id: 28, name: "Action" },
  { id: 12, name: "Adventure" },
  { id: 16, name: "Animation" },
  { id: 35, name: "Comedy" },
  { id: 80, name: "Crime" },
  { id: 99, name: "Documentary" },
  { id: 18, name: "Drama" },
  { id: 10751, name: "Family" },
  { id: 14, name: "Fantasy" },
  { id: 36, name: "History" },
  { id: 27, name: "Horror" },
  { id: 10402, name: "Music" },
  { id: 9648, name: "Mystery" },
  { id: 10749, name: "Romance" },
  { id: 878, name: "Science fiction" },
  { id: 53, name: "Thriller" },
  { id: 10752, name: "War" },
  { id: 37, name: "Western" },
] as const;

export const SORTS = [
  { id: "popular", name: "Most popular" },
  { id: "rated", name: "Best rated" },
  { id: "newest", name: "Newest" },
  { id: "loved", name: "Most voted on" },
] as const;

export const DECADES = [2020, 2010, 2000, 1990, 1980, 1970] as const;

export const RUNTIMES = [
  { id: 95, name: "Under 95 min" },
  { id: 120, name: "Under 2 hours" },
  { id: 150, name: "Under 2h 30" },
] as const;

export const RATINGS = [6, 7, 8] as const;

export type SortId = (typeof SORTS)[number]["id"];

export type Filters = {
  q?: string;
  service?: number;
  genre?: number;
  mood?: string;
  sort?: SortId;
  decade?: number;
  runtime?: number;
  rating?: number;
};

/** Ready-made filters named after how the evening feels. */
export const MOODS: { id: string; name: string; hint: string; params: Record<string, string> }[] = [
  { id: "ghost-stories", name: "Ghost stories", hint: "Horror", params: { with_genres: "27", without_genres: "16" } },
  { id: "belly-laughs", name: "Belly laughs", hint: "Comedy", params: { with_genres: "35" } },
  { id: "under-a-blanket", name: "Under a blanket", hint: "Romance", params: { with_genres: "10749" } },
  { id: "edge-of-the-log", name: "Edge of the log", hint: "Thriller", params: { with_genres: "53" } },
  { id: "far-from-home", name: "Far from home", hint: "Adventure or fantasy", params: { with_genres: "12|14" } },
  {
    id: "early-night",
    name: "Early night",
    hint: "Under 95 minutes",
    params: { "with_runtime.lte": "95", "with_runtime.gte": "60" },
  },
  {
    id: "off-the-trail",
    name: "Off the trail",
    hint: "Well rated, rarely picked",
    params: { "vote_average.gte": "7.2", "vote_count.gte": "150", "vote_count.lte": "2500" },
  },
  {
    id: "old-favourites",
    name: "Old favourites",
    hint: "Before 2000, well rated",
    params: { "primary_release_date.lte": "1999-12-31", "vote_average.gte": "7", "vote_count.gte": "800" },
  },
];

const NUMERIC = ["service", "genre", "decade", "runtime", "rating"] as const;

export function readFilters(get: (key: string) => string | null | undefined): Filters {
  const filters: Filters = {};
  const q = get("q")?.trim();
  if (q) filters.q = q.slice(0, 100);
  for (const key of NUMERIC) {
    const value = Number(get(key));
    if (Number.isFinite(value) && value > 0) filters[key] = value;
  }
  const mood = get("mood");
  if (MOODS.some((m) => m.id === mood)) filters.mood = mood!;
  const sort = SORTS.find((s) => s.id === get("sort"));
  if (sort) filters.sort = sort.id;
  return filters;
}

export function writeFilters(filters: Filters): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value) params.set(key, String(value));
  return params.toString();
}
