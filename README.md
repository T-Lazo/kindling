# Kindling

A film picker for two people who can never agree on what to watch.

Kindling works like a dating app for films. You swipe through a deck, keep the ones you would watch and toss the rest on the campfire. Then your other half does the same, and you see the films you both kept.

It is built for Ireland. Most "best of Netflix" lists are written for the US catalogue, so half the films on them can't be played here. Kindling only calls a film available if it is streaming on Irish Netflix, and it shows the IMDb and Rotten Tomatoes scores next to every title.

## What it does

- **Swipe** deals films by mood, service and length. Kept films put a log on the fire, tossed posters burn
- **Together** gives two people the same films, on one phone or through a link, and shows only what you both kept
- **Browse** searches and filters every film, or only what is on Irish Netflix, Prime Video, Disney+ and five others
- **Shortlist** holds what you kept. If you still can't choose, let the fire pick

There are no accounts. Your choices stay in your browser.

## Run it

You need Node 20.9 or newer and a free [TMDB API key](https://www.themoviedb.org/settings/api).

```bash
npm install
cp .env.example .env   # then paste your key after TMDB_KEY=
npm run dev
```

Open <http://localhost:3000>. The first visit takes a few seconds longer while the IMDb scores download.

To use it on your phones without hosting it, run `npm run build && npm start` and open `http://<your computer's IP address>:3000` on the same wifi. Links made in Together only work for someone who can reach that address.

## Host it

Kindling runs on [Vercel](https://vercel.com/new) as it is. Import the repo, add `TMDB_KEY` as an environment variable and deploy. After that, every merge to `main` goes live by itself.

Share <https://kindling-plum.vercel.app>, the address under Domains in the Vercel project. Vercel also serves the site from longer addresses, such as `kindling-tazo-web.vercel.app`, and those ask for a Vercel login. The live site moves you from them to the public one, so links you copy from it open for anyone. Pull request previews stay locked, so don't share links from those.

`vercel.json` runs it in Dublin. Search engines are asked not to list the site, because the IMDb scores are for personal use.

## Where the numbers come from

| What | Source | Worth knowing |
| --- | --- | --- |
| Films, trailers and Irish availability | [TMDB](https://www.themoviedb.org), with streaming data from [JustWatch](https://www.justwatch.com/ie) | Can be a day or two behind the services. Browse and Swipe leave out films with very few ratings |
| IMDb scores | [IMDb's ratings file](https://developer.imdb.com/non-commercial-datasets/) | Personal, non-commercial use only. Each film's score is saved for a day. The full file stays in `.cache/` for a week, except on Vercel, where a new server downloads it when it meets a new film |
| Rotten Tomatoes scores | [Wikidata](https://www.wikidata.org) | Rotten Tomatoes has no free API, so scores can be out of date and some new films have none. Film pages show the date |

`scripts/check_tmdb.py` compares the Irish and US Netflix lists and prints titles to look up by hand.

## Built with

Next.js, React and TypeScript, with Tailwind CSS, Base UI, Motion, Lucide and Sonner. The fire and the burning posters are WebGL shaders. Sound effects are from the CC0 [sfx-kit](https://github.com/wyzowl/sfx-kit).

The colours, type and motion rules are in [docs/design.md](docs/design.md).

This product uses the TMDB API but is not endorsed or certified by TMDB.

## Licence

The code is under the [MIT licence](LICENSE). That doesn't cover the film posters, film data or scores, which belong to the sources above and have their own terms.
