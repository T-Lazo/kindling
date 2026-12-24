const link = "text-linen underline decoration-line-strong underline-offset-4 hover:text-cream";

/** Credits the data providers ask for. */
export function Footer() {
  return (
    <footer className="relative mx-auto max-w-[1360px] px-4 pt-16 pb-24 text-[13px] leading-5 text-ash sm:pb-10 lg:px-8">
      <p className="max-w-[78ch]">
        Film details from <a className={link} href="https://www.themoviedb.org">TMDB</a>, and Irish streaming availability
        from <a className={link} href="https://www.justwatch.com/ie">JustWatch</a>. This product uses the TMDB API but is not
        endorsed or certified by TMDB. IMDb scores are courtesy of <a className={link} href="https://www.imdb.com">IMDb</a>,
        used with permission. Rotten Tomatoes scores come through{" "}
        <a className={link} href="https://www.wikidata.org">Wikidata</a>, so they can lag behind the site.
      </p>
    </footer>
  );
}
