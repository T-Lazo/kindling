import "server-only";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { gunzip } from "node:zlib";

const DATASET = "https://datasets.imdbws.com/title.ratings.tsv.gz";
const WEEK = 7 * 24 * 60 * 60 * 1000;
const MIN_VOTES = 100;

type ImdbScore = { rating: number; votes: number };

/** Packs a score into one number, because the map holds a few hundred thousand of them. */
const pack = (rating: number, votes: number) => votes * 100 + Math.round(rating * 10);
const unpack = (packed: number): ImdbScore => ({
  rating: (packed % 100) / 10,
  votes: Math.floor(packed / 100),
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

async function loadImdb(): Promise<Map<number, number>> {
  const text = (await promisify(gunzip)(await readDataset())).toString("latin1");
  const scores = new Map<number, number>();
  let start = text.indexOf("\n") + 1;
  while (start < text.length) {
    let end = text.indexOf("\n", start);
    if (end === -1) end = text.length;
    const [id, rating, votes] = text.slice(start, end).split("\t");
    if (Number(votes) >= MIN_VOTES) scores.set(Number(id.slice(2)), pack(Number(rating), Number(votes)));
    start = end + 1;
  }
  return scores;
}

// Kept on globalThis so a hot reload does not parse the file again.
const store = globalThis as typeof globalThis & { imdbScores?: Promise<Map<number, number>> };

export async function imdbScore(imdbId: string | null): Promise<ImdbScore | null> {
  if (!imdbId) return null;
  store.imdbScores ??= loadImdb().catch((error) => {
    console.error("IMDb scores unavailable:", error);
    store.imdbScores = undefined;
    return new Map();
  });
  const packed = (await store.imdbScores).get(Number(imdbId.slice(2)));
  return packed === undefined ? null : unpack(packed);
}

type Binding = Record<string, { value: string } | undefined>;

/**
 * Tomatometer scores for a batch of IMDb ids, read from Wikidata.
 * Rotten Tomatoes has no public API. These can lag the site, so each score carries its date.
 */
export async function tomatometers(imdbIds: string[]): Promise<Map<string, { score: number; asOf: string | null }>> {
  const found = new Map<string, { score: number; asOf: string | null }>();
  const ids = [...new Set(imdbIds)].filter((id) => /^tt\d+$/.test(id)).sort();
  if (!ids.length) return found;
  const query = `SELECT ?imdb ?score ?when WHERE {
    VALUES ?imdb { ${ids.map((id) => `"${id}"`).join(" ")} }
    ?film wdt:P345 ?imdb; p:P444 ?review.
    ?review ps:P444 ?score; pq:P447 wd:Q105584; pq:P459 wd:Q108403393.
    OPTIONAL { ?review pq:P585 ?when }
  }`;
  try {
    const response = await fetch(`https://query.wikidata.org/sparql?query=${encodeURIComponent(query)}`, {
      headers: { Accept: "application/sparql-results+json", "User-Agent": "film-picker/1.0" },
      next: { revalidate: 60 * 60 * 24 * 3 },
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return found;
    const data = (await response.json()) as { results: { bindings: Binding[] } };
    for (const row of data.results.bindings) {
      const score = Number.parseInt(row.score?.value ?? "", 10);
      const imdb = row.imdb?.value;
      if (!imdb || !(score >= 0 && score <= 100)) continue;
      const asOf = row.when?.value.slice(0, 10) ?? null;
      const known = found.get(imdb);
      if (!known || (asOf ?? "") > (known.asOf ?? "")) found.set(imdb, { score, asOf });
    }
  } catch {
    // Scores are a bonus. A slow lookup must never hold up the films.
  }
  return found;
}
