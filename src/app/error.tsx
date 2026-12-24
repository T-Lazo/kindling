"use client";

import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <Notice title="The films didn't load">
      <p>TMDB may be having a moment. Your shortlist is safe.</p>
      <Button look="ember" onClick={reset} className="mt-6">
        Try again
      </Button>
    </Notice>
  );
}
