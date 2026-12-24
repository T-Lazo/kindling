/** A round for two, small enough to fit in a link. It goes after the #, so it never reaches the server. */
export type Camp = { names: [string, string]; films: number[]; kept: number[] };

export function packCamp({ names, films, kept }: Camp): string {
  const json = JSON.stringify([names, films, kept.map((id) => films.indexOf(id))]);
  const bytes = new TextEncoder().encode(json);
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function unpackCamp(hash: string): Camp | null {
  const packed = hash.match(/^#camp=([\w-]+)$/)?.[1];
  if (!packed) return null;
  try {
    const bytes = Uint8Array.from(atob(packed.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    const [names, films, kept] = JSON.parse(new TextDecoder().decode(bytes));
    const ids = (films as unknown[]).filter((id): id is number => Number.isInteger(id)).slice(0, 40);
    if (!ids.length || !Array.isArray(names) || !Array.isArray(kept)) return null;
    return {
      names: [String(names[0]).slice(0, 24), String(names[1]).slice(0, 24)],
      films: ids,
      kept: (kept as number[]).map((i) => ids[i]).filter(Boolean),
    };
  } catch {
    return null;
  }
}
