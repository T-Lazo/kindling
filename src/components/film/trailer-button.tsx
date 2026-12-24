"use client";

import { Play } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { Film } from "@/lib/types";
import { Button } from "../ui/button";
import { Sheet } from "../ui/sheet";

/** Looks the trailer up on first press unless it is passed in. */
export function TrailerButton({
  film,
  trailer: given,
  look = "plain",
}: {
  film: Pick<Film, "id" | "title">;
  trailer?: string;
  look?: "plain" | "quiet";
}) {
  const [trailer, setTrailer] = useState(given ?? null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function watch() {
    if (trailer) return setOpen(true);
    setBusy(true);
    try {
      const response = await fetch(`/api/trailer/${film.id}`);
      const { key } = (await response.json()) as { key: string | null };
      if (!key) return void toast(`No trailer found for ${film.title}`);
      setTrailer(key);
      setOpen(true);
    } catch {
      toast("The trailer didn't load. Try again in a moment");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button look={look} onClick={watch} disabled={busy}>
        <Play size={18} strokeWidth={1.5} />
        Trailer
      </Button>
      <Sheet title={film.title} open={open} onOpenChange={setOpen} wide>
        {trailer && (
          <iframe
            title={`${film.title} trailer`}
            src={`https://www.youtube-nocookie.com/embed/${trailer}?autoplay=1&rel=0`}
            allow="autoplay; encrypted-media; fullscreen"
            className="aspect-video w-full rounded-control bg-night"
          />
        )}
      </Sheet>
    </>
  );
}
