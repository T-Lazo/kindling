import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";
import { image } from "@/lib/format";

/** TMDB serves its own sizes, so the browser picks one and Next's image optimiser stays out of it. */
export function Poster({
  path,
  title,
  sizes,
  className,
  ...props
}: { path: string | null; title: string } & Omit<ComponentProps<"img">, "src" | "srcSet" | "alt">) {
  if (!path) {
    return (
      <div className={cn("flex aspect-2/3 items-end rounded-card bg-moss p-4", className)}>
        <span className="text-[18px] leading-6 font-medium">{title}</span>
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={image(path, "w500")}
      srcSet={`${image(path, "w185")} 185w, ${image(path, "w342")} 342w, ${image(path, "w500")} 500w, ${image(path, "w780")} 780w`}
      sizes={sizes}
      alt={`${title} poster`}
      width={500}
      height={750}
      // The fire reads the poster's pixels, which needs a cross-origin copy in the cache.
      crossOrigin="anonymous"
      // Firefox writes the alt text across the card until the picture arrives.
      className={cn("aspect-2/3 w-full rounded-card bg-moss object-cover text-transparent", className)}
      {...props}
    />
  );
}
