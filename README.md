# NextServiceStation

NextServiceStation is a website designed to solve a problem that has annoyed me for ages, why is it so hard to find what the next service station on the motorway is? Why is it such an annoyingly low information problem? Sure, you can squint at that that big green sign that tells you what’s at the next service station, but how do you know what’s at the service station after? It’s important information! Example: the nearest one might have a Starbucks, but I’d rather wait until the next one if it has a Costa.

This struck me as not only annoying, but incredibly easy to solve. So I did.

**It does exactly what is says on the tin. It tells you the NextServiceStation™.**

## How it works
It works by taking two sets of GPS coordinates (technically GNSS, but no one knows the difference), and then working out which motorway you are on, which direction you are heading, and then which service stations are the next ones along. It then tells you what’s there: fuel, food, shops, etc.

## The data
* The data regarding the list of service stations, where they are, and what they have is collected from both the brilliant [Motorway Services Online](https://motorwayservices.uk/) and [Wikipedia](https://en.wikipedia.org/wiki/List_of_motorway_service_areas_in_the_United_Kingdom).
* The fuel price data is collected from the [Access fuel price data scheme setup by the CMA](https://www.gov.uk/guidance/access-fuel-price-data).
* The motorway path data is from the [Overpass API](https://wiki.openstreetmap.org/wiki/Overpass_API)

## The tech stack
* The backend core api is written in Go.
* The database is Postgres (with PostGIS extension).
* There is also the data collection scripts, which access the various APIs to collect data on a cron job, these are written in Python.

## How it’s deployed
NextServiceStation is packaged into 3 containers: backend, frontend, and the Postgres database. These are all orchestrated by Docker Compose. In production, the whole thing is deployed on a cheap Hetzner VPS.

## Disclaimer
There is probably bugs, the scraped data sometimes comes out really weird in a way very slow tedious manual QA can fix. I’ll probably fix them at some point. Maybe. If you find a bug, you can tell me and I’ll fix it if it’s quick and easy