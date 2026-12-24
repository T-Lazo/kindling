import { cn } from "@/lib/cn";
import { monthYear, votes } from "@/lib/format";
import type { Scores as ScoresType } from "@/lib/types";

const FRESH = 60;

/** A ripe tomato at 60% and over, a splat below. */
export function Tomato({ score, size = 14 }: { score: number; size?: number }) {
  return score >= FRESH ? (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden className="shrink-0">
      <path d="M8 4.4c3.5-1.3 6.3.8 6.3 4.3 0 3.4-2.8 5.8-6.3 5.8S1.7 12.1 1.7 8.7C1.7 5.2 4.5 3.1 8 4.4Z" fill="var(--color-fresh)" />
      <path d="M8 4.8 5.2 2.9M8 4.8l2.9-1.9M8 4.8V1.5" stroke="var(--color-rotten)" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ) : (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden className="shrink-0">
      <path
        d="m8 1.5 1.5 2.9 3-1.7-.5 3.3 3.1.6-2.4 2.2 2 2.8-3.3-.3-.2 3.2-2.5-2.2-2.4 2.5-.5-3.3-3.3.7 1.7-2.9L1 7.3l3.3-.6-.8-3.3 3.1 1.4Z"
        fill="var(--color-rotten)"
      />
    </svg>
  );
}

/** One line of scores for listings. */
export function ScoreLine({ scores, className }: { scores: ScoresType; className?: string }) {
  if (scores.imdb === null && scores.rt === null) {
    return <p className={cn("text-[13px] text-ash", className)}>No scores yet</p>;
  }
  return (
    <p className={cn("numeric flex items-center gap-3 text-[14px] leading-5", className)}>
      {scores.imdb !== null && (
        <span className="flex items-baseline gap-1.5">
          <span className="text-[12px] text-ash">IMDb</span>
          <span className="font-medium">{scores.imdb.toFixed(1)}</span>
        </span>
      )}
      {scores.rt !== null && (
        <span className="flex items-center gap-1.5">
          <Tomato score={scores.rt} />
          <span className="sr-only">Rotten Tomatoes</span>
          <span className="font-medium">{scores.rt}%</span>
        </span>
      )}
    </p>
  );
}

/** The full figures, with where each came from and how fresh it is. */
export function ScoreBoard({ scores, className }: { scores: ScoresType; className?: string }) {
  return (
    <dl className={cn("numeric flex flex-wrap gap-x-6 gap-y-4", className)}>
      <div>
        <dd className="text-[30px] leading-8 font-medium">{scores.imdb?.toFixed(1) ?? "–"}</dd>
        <dt className="mt-1 text-[13px] leading-5 text-ash">
          IMDb{scores.imdbVotes ? `, ${votes(scores.imdbVotes)} votes` : ""}
        </dt>
      </div>
      <div>
        <dd className="flex items-center gap-2 text-[30px] leading-8 font-medium">
          {scores.rt === null ? (
            "–"
          ) : (
            <>
              <Tomato score={scores.rt} size={24} />
              {scores.rt}%
            </>
          )}
        </dd>
        <dt className="mt-1 text-[13px] leading-5 text-ash">
          Rotten Tomatoes{scores.rtAsOf ? `, ${monthYear(scores.rtAsOf)}` : ""}
        </dt>
      </div>
    </dl>
  );
}
