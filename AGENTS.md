# Working on NextServiceStation

Notes for whoever, or whatever, picks this up next. Start with `README.md` for what the app is, and `pipelines/README.md` and `pipelines/fuel/README.md` for the data. This file has what those don't: how Evan likes things done, what's been decided, and what will catch you out.

The app answers one question for someone on a motorway: what's at the next services, and the one after that? If a change doesn't help with that, it probably isn't needed.

## Finding your way around

| | |
|---|---|
| Which motorway you're on, and what's ahead | `api/internal/gis/road.go` |
| Database queries | `api/internal/gis/gis.go` |
| The one endpoint, `POST /nss` | `api/internal/handlers/handlers.go`, described in `api/openapi.yaml` |
| The page, and what scrolls where | `web/nss-fe/src/App.tsx` |
| The road drawing, and how it moves | `web/nss-fe/src/components/Road.tsx`, `src/hooks/useDrive.ts` |
| Filters | `web/nss-fe/src/utils/wants.ts` |
| Tidying shop names, and what counts as self-serve | `web/nss-fe/src/utils/places.ts` |
| Colours, day and night | `web/nss-fe/src/index.css` |

`python/` is an API client generated from `openapi.yaml`. Don't edit it by hand.

## Running it

To work on the frontend, use the live API. There's nothing else to set up:

```bash
cd web/nss-fe && npm ci
VITE_API_URL=https://api.nextservicestation.co.uk npm run dev
```

Add `-- --host` to open it on a phone on the same wifi. "Use my location" only works on `localhost` or over https, so use "Pick a motorway" there.

To work on the API, copy `.env.example` to `.env` and fill it in, then run `docker compose up -d postgis`, `./scripts/run-pipelines.sh` and `POSTGRES_HOST=localhost make run`. It's on port 8080.

Before opening a PR, run what CI does:

```bash
cd api && gofmt -s -l . && go vet ./... && golangci-lint run && go test ./...
cd web/nss-fe && npx tsc --noEmit -p tsconfig.app.json && npm run lint && npx prettier --check src && npm run build
uvx ruff check && uvx ruff format --check
cd pipelines/fuel && uv run --with pytest pytest   # and in pipelines/facilities
```

The handler tests are skipped unless `TEST_DATABASE_URL` is set. Point it at an empty PostGIS database: with the real tables in it, one of them fails.

## Pull requests

- Branch from the latest `main`, as `feat/…` or `fix/…`. One concern each.
- Don't stack PRs unless one truly can't work without the other. Stacks have gone wrong twice here: a PR got merged into another PR's branch and never reached `main`.
- Evan merges. Never merge, and never push to `main`.
- Title: `feat: …` or `fix: …`, lower case, short.
- Body: 2–4 plain bullets on what people now get. No headings, file lists or test plans. If something wasn't tested, say so.
- If it changes how anything looks, add a light-mode screenshot under the bullets, and look at it first. Pictures live on the `pr-assets` branch, which is never merged.
- Evan is the only author. No co-author lines, no "generated with", and no mention of AI in commits or PRs.
- Evan often has the app open from their own checkout while you work. Use a git worktree, and leave their files, branch and servers alone.

## How Evan likes it

**Say less.** Most of the copy written for this app has been deleted since. Before adding a sentence, try the page without it. If it's needed, make it short and plain. Things that went: a line explaining the road sign, "Choose what you fancy and we'll find the first place to stop for it", a paragraph about needing to be moving, and a footer full of credits.

**Trust people to work it out.** The list says what's at the services. It doesn't say which places are over the footbridge, because you'll see that when you get there.

**Nothing moves unless it has to.** Opening the motorway picker shouldn't push the footer around, and choosing a filter shouldn't make the page jump. If something does need to move, animate it.

**Line things up properly.** Evan notices a few pixels, and will ask for "slightly". Make small adjustments, and measure them instead of guessing.

**Motion is part of the fun.** The car drives while you wait and rolls up to the results. It always goes forwards, and respects reduced motion.

**The phone comes first.** People use this in a car. The home screen fits without scrolling, down to an iPhone SE. Keep the layout: Evan likes it.

**Prefer the simple fix.** Keep the structure that's there and go for the low-hanging fruit. When you explain something, start with the answer, in plain words.

## The look

A road seen from above, running down the page. You drive down it, so services on your left are on the right of the screen, on slip roads spaced out by how many miles apart they are. In dark mode the paint fades and the cat's eyes light up.

- The colours are verge green, tarmac, road-paint white, amber for whatever you've chosen, and motorway-sign blue for the buttons that set you off. Use the variables in `index.css`, which cover day and night.
- The one typeface is National Park.
- No cards, shadows, gradients or company logos. The old design had those.
- Capitals like a sentence, not Like A Title.

## What's been decided

| | Why |
|---|---|
| Follow the road to find what's ahead, not a straight line | Straight lines went wrong on the M25 and anywhere the road bends. In simulated drives, the next three went from 94% to 99.7% right. |
| Distances are miles along the road | In a straight line they read up to 35% short. |
| Only show the side of the road you can drive into | The two sides often have different shops, and some services are only on one side. |
| Where there's a footbridge or subway, both sides' places are in one list | You can walk to all of them. |
| Show every service station left on the motorway, not the next five (#40) | The M1 from London stopped at Watford Gap. |
| Costa Express and other machines are "self-serve only", and don't count as a Costa | Nobody stops for one thinking it's a café. |
| Fuel prices come from the government's Fuel Finder CSV, matched to garages by hand in `forecourts.csv` | Matching by distance picked cheaper garages that aren't at the services. |

## What will catch you out

**Data**
- `motorways` stores points as (lat, lon). `service_stations` stores them as (lon, lat).
- Points in `motorways` are in the order you drive past them. Following the road depends on that.
- `service_stations` has a row for each side, like "Birch Eastbound". The API takes the side off the name.
- Run the pipelines in order. They're safe to run again, and a failed download keeps the old data. Keep it that way.
- motorwayservices.uk blocks scrapers, so don't count on `facilities.py`, and don't work around the block. Edit `facilities.json` by hand, using a source that allows it.
- Never log where someone is.

**iPhones**
- Safari ignores a short smooth scroll to exactly 0, so scroll to 1.
- Something that has faded out can leave a ghost behind. That's why `.scenery` has its own layer and gets hidden.
- Chrome at iPhone size shows neither of these. The iPhone simulator shows the first but not the second, so ask Evan to try things on a real one.

**Layout**
- The slip roads are drawn by measuring anything marked `data-bay`, and the car lines up with `data-car`. Keep both if you move things.
- The space above the home screen's button assumes everything else is about 33rem tall. Check a small phone if you add anything.

## Loose ends

- "Cheapest petrol" looks as far as the list goes. Once #40 is in, that can be 185 miles away. Limiting the fuel filters to about 50 miles has been suggested, and Evan hasn't decided.
- The fuel prices' licence asks for the source to be credited, and the app doesn't any more. A small "Fuel prices from GOV.UK" under the results has been suggested.
- #24 finds your direction properly in slow traffic, but has conflicts with `main`. Two GPS readings half a second apart are mostly noise at 5mph.
- The fading "shadow" fix in #38 was never confirmed on a real iPhone.
- The fuel CSV is updated twice a day, so the fuel pipeline should run about that often.
- `scripts/deploy.sh` updates a server over SSH, but the live site and API are now on Railway. Ask Evan before deploying anything.

## Keeping this useful

When Evan corrects you, picks between options, or something here stops being true, change this file in the same PR. Keep entries short, put each fact in one place, and delete what's out of date.
