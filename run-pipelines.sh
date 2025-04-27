(cd pipelines/motorway-parser && uv run parser.py)
(cd pipelines/service-stations && uv run upload_service_stations.py)
(cd pipelines/fuel && uv run fuel.py)
(cd pipelines/facilities && uv run upload.py)