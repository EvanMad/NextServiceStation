# Runs every pipeline once, then exits. Build from this folder: docker build pipelines
# This base image includes the compiler and libpq headers that psycopg2 needs
FROM python:3.12-bookworm

# Use the image's Python for all the pipelines instead of downloading the pinned ones
ENV UV_PYTHON=3.12 UV_PYTHON_DOWNLOADS=never UV_LINK_MODE=copy PYTHONUNBUFFERED=1

RUN pip install --no-cache-dir uv==0.6.6

WORKDIR /app/pipelines
COPY . .

RUN for p in motorway service-stations fuel facilities; do \
      uv sync --locked --no-dev --project "$p" || exit 1; \
    done

# Everything is installed above, so don't check again at run time
ENV UV_NO_SYNC=1

CMD ["./run.sh"]
