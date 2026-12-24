import { connection } from "next/server";
import { MissingKey } from "@/components/notice";
import { SwipeScreen } from "@/components/screens/swipe-screen";
import { NETFLIX } from "@/lib/catalogue";
import { findFilms, MissingKeyError } from "@/lib/tmdb";
import type { FilmPage } from "@/lib/types";

const NOTHING: FilmPage = { films: [], page: 0, totalPages: 1, totalResults: 0 };

export default async function SwipePage() {
  await connection();
  let first = NOTHING;
  try {
    first = await findFilms({ service: NETFLIX });
  } catch (error) {
    if (error instanceof MissingKeyError) return <MissingKey />;
    // The deck asks again from the browser and explains if that fails too.
    console.error(error);
  }
  return <SwipeScreen first={first} />;
}
