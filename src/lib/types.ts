export type Service = { id: number; name: string; logo: string | null };

export type Scores = {
  imdb: number | null;
  imdbVotes: number | null;
  /** Tomatometer, 0 to 100. */
  rt: number | null;
  /** When the Tomatometer was last recorded, as YYYY-MM-DD. */
  rtAsOf: string | null;
  tmdb: number | null;
};

export type Film = {
  id: number;
  imdbId: string | null;
  title: string;
  year: number | null;
  overview: string;
  poster: string | null;
  backdrop: string | null;
  runtime: number | null;
  genres: string[];
  cert: string | null;
  scores: Scores;
  /** Subscription services carrying it in Ireland. */
  services: Service[];
};

export type FilmPage = {
  films: Film[];
  page: number;
  totalPages: number;
  totalResults: number;
};

export type Person = { id: number; name: string; role: string; photo: string | null };

export type FilmDetails = Film & {
  tagline: string | null;
  trailer: string | null;
  cast: Person[];
  directors: string[];
  rentFrom: Service[];
  watchLink: string | null;
  similar: Film[];
};
