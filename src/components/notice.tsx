import type { ReactNode } from "react";

export function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-[520px] px-4 py-24 text-center">
      <h1 className="text-[28px] leading-9 font-medium">{title}</h1>
      <div className="mt-3 text-linen">{children}</div>
    </div>
  );
}

export const MissingKey = () => (
  <Notice title="Kindling needs a TMDB key">
    <p>
      Copy <code>.env.example</code> to <code>.env</code>, paste a free key from themoviedb.org after{" "}
      <code>TMDB_KEY=</code> and restart.
    </p>
  </Notice>
);
