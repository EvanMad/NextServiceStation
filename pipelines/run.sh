#!/bin/sh
# Fills the database. The order matters: fuel and facilities need the service stations. Fuel is
# last because it's the likeliest to fail, and nothing else depends on it.
set -e
cd "$(dirname "$0")"

(cd motorway && uv run motorway.py)
(cd service-stations && uv run upload_service_stations.py)
(cd facilities && uv run upload.py)
(cd fuel && uv run fuel.py)
