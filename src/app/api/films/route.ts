import { NextResponse, type NextRequest } from "next/server";
import { readFilters } from "@/lib/catalogue";
import { filmsByIds, findFilms, MissingKeyError } from "@/lib/tmdb";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  try {
    const ids = params.get("ids");
    if (ids) {
      const wanted = ids.split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0);
      return NextResponse.json({ films: await filmsByIds(wanted.slice(0, 40)) });
    }
    const page = Math.min(Math.max(Number(params.get("page")) || 1, 1), 500);
    return NextResponse.json(await findFilms(readFilters((key) => params.get(key)), page));
  } catch (error) {
    if (error instanceof MissingKeyError) {
      return NextResponse.json({ error: "missing-key" }, { status: 503 });
    }
    console.error(error);
    return NextResponse.json({ error: "unavailable" }, { status: 502 });
  }
}
