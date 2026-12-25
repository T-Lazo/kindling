import "server-only";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { gunzip } from "node:zlib";
import { unstable_cache } from "next/cache";

const DATASET = "https://datasets.imdbws.com/title.ratings.tsv.gz";
const WEEK = 7 * 24 * 60 * 60 * 1000;
/** Next counts in seconds. */
const DAY = 24 * 60 * 60;
const MIN_VOTES = 100;

type ImdbScore = { rating: number; votes: number };

/** Packs a score into one number, because the map holds a few hundred thousand of them. */
const pack = (tenths: number, votes: number) => votes * 128 + tenths;
const unpack = (packed: number): ImdbScore => ({
  rating: (packed % 128) / 10,
  votes: Math.floor(packed / 128),
});

async function readDataset(): Promise<Buffer> {
  for (const dir of [path.join(process.cwd(), ".cache"), path.join(tmpdir(), "film-scores")]) {
    const file = path.join(dir, "title.ratings.tsv.gz");
    const age = await stat(file).then((s) => Date.now() - s.mtimeMs, () => Infinity);
    if (age < WEEK) return readFile(file);
  }
  const response = await fetch(DATASET, { cache: "no-store" });
  if (!response.ok) throw new Error(`IMDb ratings returned ${response.status}`);
  const data = Buffer.from(await response.arrayBuffer());
  for (const dir of [path.join(process.cwd(), ".cache"), path.join(tmpdir(), "film-scores")]) {
    try {
      await mkdir(dir, { recursive: true });
      await writeFile(path.join(dir, "title.ratings.tsv.gz"), data);
      break;
    } catch {
      // Read-only disk. Try the next place, or carry on without a copy.
    }
  }
  return data;
}

const TAB = 9;
const NEWLINE = 10;
const ZERO = 48;

/**
 * Reads the file byte by byte, because splitting it into strings is slow and on a fresh server
 * somebody is waiting for this. Each line is tt<id>, rating and votes, with tabs between them.
 * Digits build up a number and everything else is skipped, so a rating of 8.8 comes out as 88.
 */
async function loadImdb(): Promise<Map<number, number>> {
  const data = await promisify(gunzip)(await readDataset());
  const scores = new Map<number, number>();
  let id = 0;
  let tenths = 0;
  let number = 0;
  let onRating = false;
  for (let at = data.indexOf(NEWLINE) + 1; at < data.length; at++) {
    const byte = data[at];
    if (byte >= ZERO && byte < ZERO + 10) {
      number = number * 10 + byte - ZERO;
    } else if (byte === TAB) {
      if (onRating) tenths = number;
      else id = number;
      onRating = !onRating;
      number = 0;
    } else if (byte === NEWLINE) {
      if (number >= MIN_VOTES) scores.set(id, pack(tenths, number));
      number = 0;
    }
  }
  return scores;
}

// Kept on globalThis so a hot reload does not parse the file again.
const store = globalThis as typeof globalThis & { imdbScores?: Promise<Map<number, number>> };

function allImdbScores(): Promise<Map<number, number>> {
  store.imdbScores ??= loadImdb().catch((error) => {
    console.error("IMDb scores unavailable:", error);
    store.imdbScores = undefined;
    throw error;
  });
  return store.imdbScores;
}

/** Each film is saved on its own, because loading the whole file takes a fresh server a second or two. */
export async function imdbScore(imdbId: string | null): Promise<ImdbScore | null> {
  if (!imdbId) return null;
  const saved = unstable_cache(
    async () => {
      const packed = (await allImdbScores()).get(Number(imdbId.slice(2)));
      return packed === undefined ? null : unpack(packed);
    },
    ["imdb", imdbId],
    { revalidate: DAY },
  );
  // Scores are a bonus, so a failed load leaves them out instead of taking the film down with it.
  return saved().catch(() => null);
}

type Tomato = { score: number; asOf: string | null };
type Binding = Record<string, { value: string } | undefined>;

async function askWikidata(ids: string[]): Promise<Map<string, Tomato>> {
  const query = `SELECT ?imdb ?score ?when WHERE {
    VALUES ?imdb { ${ids.map((id) => `"${id}"`).join(" ")} }
    ?film wdt:P345 ?imdb; p:P444 ?review.
    ?review ps:P444 ?score; pq:P447 wd:Q105584; pq:P459 wd:Q108403393.
    OPTIONAL { ?review pq:P585 ?when }
  }`;
  const ask = async (patience: number): Promise<Binding[]> => {
    const response = await fetch(`https://query.wikidata.org/sparql?query=${encodeURIComponent(query)}`, {
      headers: { Accept: "application/sparql-results+json", "User-Agent": "film-picker/1.0" },
      cache: "no-store",
      signal: AbortSignal.timeout(patience),
    });
    if (!response.ok) throw new Error(`Wikidata returned ${response.status}`);
    return ((await response.json()) as { results: { bindings: Binding[] } }).results.bindings;
  };
  // Most answers take half a second, but some hang or fail. Asking again beats losing the scores.
  const rows = await ask(1500).catch((error) => {
    console.warn("Asking Wikidata again:", String(error));
    return ask(3000);
  });
  const found = new Map<string, Tomato>();
  for (const row of rows) {
    const score = Number.parseInt(row.score?.value ?? "", 10);
    const imdb = row.imdb?.value;
    if (!imdb || !(score >= 0 && score <= 100)) continue;
    const asOf = row.when?.value.slice(0, 10) ?? null;
    const known = found.get(imdb);
    if (!known || (asOf ?? "") > (known.asOf ?? "")) found.set(imdb, { score, asOf });
  }
  return found;
}

/**
 * Tomatometer scores for a batch of IMDb ids. Rotten Tomatoes has no public API, so they come from
 * Wikidata. They can lag the site, so each score carries its date.
 * Each film is saved on its own, so a film page opened from a list already has its score.
 */
export async function tomatometers(imdbIds: string[]): Promise<Map<string, Tomato>> {
  const ids = [...new Set(imdbIds)].filter((id) => /^tt\d+$/.test(id));
  const found = new Map<string, Tomato>();
  let answers: Promise<Map<string, Tomato>> | undefined;
  const lookUp = async (id: string) => {
    const saved = unstable_cache(
      async () => (await (answers ??= askWikidata(ids))).get(id) ?? null,
      ["tomatometer", id],
      { revalidate: 3 * DAY },
    );
    const tomato = await saved();
    if (tomato) found.set(id, tomato);
  };
  // Scores are a bonus, so a failed lookup leaves them out instead of taking the films down with it.
  await Promise.allSettled(ids.map(lookUp));
  return found;
}
