# NSS Pipelines

The NextServiceStation pipelines are the scripts that collect the data and insert it into the DB.

The pipelines need to be ran sequentially, typically done in this order.

Motorway -> Service Stations -> Facilities -> Fuel

## Motorway
The Motorway pipelines is the core pipelines that ingests motorway GIS data and uploads it to the database. This is probably the simplest database. At the moment it extracts the data into lat/long coordinates, but this could be adapted into a smarter format in future.

It uses the [Overpass API](https://wiki.openstreetmap.org/wiki/Overpass_API) to collect the data.

## Service Stations
This pipelines collects data on all the service stations that exist in the UK, as well as their locations (lat/lon). At the moment it collects this data from [Wikipedia](https://en.wikipedia.org/wiki/List_of_motorway_service_areas_in_the_United_Kingdom). 

This pipeline has two phases, the scrape phase and the upload phase. Since this list does not change often, only the upload is typically needded.

Where the two sides of the road have their own services, each side has its own row in `service_stations.csv`, like "Birch Eastbound" and "Birch Westbound". The API uses the end of the name to only show the side you can get to. Services you can use from both directions, like ones at a junction, have one row with just the name. `crossing` says how you can walk to the other side: `footbridge`, `subway`, or blank if you can't.

The upload removes any services that aren't in `service_stations.csv`.

Note: This pipeline should be migrated to collect the data from MSO, since it is more complete and more compatible with the facilities data collected.

## Fuel
This gets the price of petrol and diesel at each service station from the government's [Fuel Finder](https://www.gov.uk/government/collections/fuel-finder).


## Facilities
Both sides of the road are listed together in `facilities.json`. Anything that's only on one side says so, like `"northbound: KFC, SPAR"`, and is only uploaded for that side.

## Running them
`./scripts/run-pipelines.sh` runs all four in order, using the settings in `.env`. They connect to `localhost:5432` unless `PIPELINE_DB_HOST` and `PIPELINE_DB_PORT` are set.

`pipelines/Dockerfile` does the same in a container that exits when it's finished, so it can run on a schedule. It takes its settings from environment variables: `PIPELINE_DB_HOST`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DBNAME` and `POSTGRES_SSLMODE`.
