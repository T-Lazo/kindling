const IMAGES = "https://image.tmdb.org/t/p";

export const image = (path: string, size: string) => `${IMAGES}/${size}${path}`;

export function runtime(minutes: number | null): string | null {
  if (!minutes) return null;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest} min`;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

export const count = (n: number) => new Intl.NumberFormat("en-IE").format(n);

export const votes = (n: number) =>
  new Intl.NumberFormat("en-IE", { notation: "compact", maximumFractionDigits: 1 }).format(n);

export const monthYear = (date: string) =>
  new Intl.DateTimeFormat("en-IE", { month: "short", year: "numeric" }).format(new Date(date));
