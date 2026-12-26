#!/bin/sh
# Fills the database. The order matters: fuel and facilities need the service stations.
set -e
cd "$(dirname "$0")"

(cd motorway && uv run motorway.py)
(cd service-stations && uv run upload_service_stations.py)
(cd fuel && uv run fuel.py)
(cd facilities && uv run upload.py)
