set -e

(cd pipelines/motorway && uv run motorway.py)
(cd pipelines/service-stations && uv run upload_service_stations.py)
(cd pipelines/fuel && uv run fuel.py)
(cd pipelines/facilities && uv run upload.py)
