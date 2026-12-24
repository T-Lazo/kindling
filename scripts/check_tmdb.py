"""Check whether TMDB's Irish Netflix data can be trusted.

python3 scripts/check_tmdb.py                  run the checks, print titles to look up by hand
python3 scripts/check_tmdb.py "Title" "Title"  is this film on Irish Netflix, according to TMDB?
"""
import json
import random
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import date
from pathlib import Path

API = "https://api.themoviedb.org/3"
NETFLIX = 8
HORROR = 27


def load_key():
    env = Path(__file__).resolve().parent.parent / ".env"
    for line in env.read_text().splitlines() if env.exists() else []:
        name, _, value = line.partition("=")
        if name.strip() == "TMDB_KEY" and value.strip():
            return value.strip().strip("'\"")
    sys.exit("No key yet: paste it after TMDB_KEY= in .env")


def get(path, **params):
    """GET a TMDB path. Accepts either the short API key or the long read token."""
    key = load_key()
    headers = {"Accept": "application/json"}
    if key.startswith("eyJ"):
        headers["Authorization"] = f"Bearer {key}"
    else:
        params["api_key"] = key
    url = f"{API}{path}?{urllib.parse.urlencode(params)}"
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=20) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        sys.exit(f"TMDB returned {e.code} for {path}" + (" (key rejected)" if e.code == 401 else ""))
    except urllib.error.URLError as e:
        sys.exit(f"Could not reach TMDB: {e.reason}")


def horror_on_netflix(region):
    """Every horror film TMDB lists on Netflix in a region, keyed by id."""
    films, page, pages = {}, 1, 1
    while page <= pages:
        data = get("/discover/movie", with_watch_providers=NETFLIX, watch_region=region,
                   with_genres=HORROR, page=page)
        films.update((m["id"], m) for m in data["results"])
        pages = min(data["total_pages"], 500)
        if page == 1 and data["total_results"] > 3000:
            sys.exit(f"FAIL  {region} returned {data['total_results']} films: filter not applied")
        page += 1
    return films


def irish_services(film_id):
    """Subscription services TMDB lists for a film in Ireland, as {id: name}."""
    ie = get(f"/movie/{film_id}/watch/providers")["results"].get("IE", {})
    return {p["provider_id"]: p["provider_name"] for p in ie.get("flatrate", [])}


def label(film):
    return f"{film['title']} ({(film.get('release_date') or '????')[:4]})"


def report(ok, text):
    print(("PASS  " if ok else "FAIL  ") + text)


def run_checks():
    providers = {p["provider_id"]: p["provider_name"]
                 for p in get("/watch/providers/movie", watch_region="IE")["results"]}
    report("Netflix" in providers.get(NETFLIX, ""), f"provider 8 in Ireland is {providers.get(NETFLIX)}")

    unfiltered = get("/discover/movie", with_genres=HORROR)["total_results"]
    ie, us = horror_on_netflix("IE"), horror_on_netflix("US")
    report(50 <= len(ie) <= 2000, f"{len(ie)} horror films on Irish Netflix ({unfiltered} on TMDB overall)")

    today = date.today().isoformat()
    future = [label(m) for m in ie.values() if (m.get("release_date") or "") > today]
    report(not future, f"{len(future)} unreleased films in the list {future[:5] or ''}")

    ie_only = [m for i, m in ie.items() if i not in us]
    us_only = [m for i, m in us.items() if i not in ie]
    report(bool(ie_only and us_only), f"regions differ: {len(ie_only)} Ireland only, {len(us_only)} US only")

    sample = random.sample(list(ie.values()), min(10, len(ie)))
    agree = sum(NETFLIX in irish_services(m["id"]) for m in sample)
    report(agree == len(sample), f"{agree}/{len(sample)} sampled films confirmed by the per-film endpoint")

    print("\nSearch these on Netflix in Ireland. They SHOULD be there:")
    for m in random.sample(ie_only, min(5, len(ie_only))):
        print("  [ ]", label(m))
    print("\nThese should NOT be there (US only):")
    known = sorted(us_only, key=lambda m: -m.get("vote_count", 0))[:20]
    for m in random.sample(known, min(5, len(known))):
        print("  [ ]", label(m))


def look_up(title):
    print(f"\n{title}")
    for m in get("/search/movie", query=title)["results"][:3]:
        services = irish_services(m["id"])
        print(f"  {'YES' if NETFLIX in services else 'no '}  {label(m)}: "
              f"{', '.join(services.values()) or 'no subscription service'}")


if __name__ == "__main__":
    if sys.argv[1:]:
        for t in sys.argv[1:]:
            look_up(t)
    else:
        run_checks()
