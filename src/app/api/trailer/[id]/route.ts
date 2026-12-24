import { NextResponse } from "next/server";
import { trailerFor } from "@/lib/tmdb";

export async function GET(_request: Request, { params }: RouteContext<"/api/trailer/[id]">) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ key: null }, { status: 400 });
  try {
    return NextResponse.json({ key: await trailerFor(id) });
  } catch {
    return NextResponse.json({ key: null }, { status: 502 });
  }
}
