import overpy  # type: ignore
import pandas as pd
import requests
from shapely.geometry import Point
from sqlalchemy import create_engine, text
import os
import time
from dotenv import load_dotenv

dotenv_path = os.path.join(os.path.dirname(__file__), "..", "..", ".env")
load_dotenv(dotenv_path)
print("Motorway data pipeline running...")

# Initialize Overpass API
api = overpy.Overpass()

# Query motorways in the UK. [timeout:] raises Overpass's server-side limit from the
# default 180s, which a UK-wide query can exceed (returned as a 504)
query = """
[out:json][timeout:600];
way[highway=motorway](50.0, -6.0, 56.0, 2.0); // Bounding box for the UK
out body;
>;
out skel qt;
"""

# The public Overpass instances are often overloaded, so retry across mirrors
OVERPASS_URLS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
]


def fetch_overpass(query: str, attempts: int = 3) -> bytes:
    # Overpass rejects the default Python-urllib user agent (which overpy's api.query()
    # sends) with a 406, so fetch with an identifying user agent and parse with overpy
    headers = {
        "User-Agent": "NextServiceStation/1.0 (+https://nextservicestation.co.uk)"
    }
    for attempt in range(1, attempts + 1):
        for url in OVERPASS_URLS:
            try:
                response = requests.post(
                    url, data={"data": query}, headers=headers, timeout=660
                )
                response.raise_for_status()
                return response.content
            except requests.RequestException as e:
                print(f"Overpass request to {url} failed (attempt {attempt}): {e}")
        if attempt < attempts:
            time.sleep(30 * attempt)
    raise RuntimeError("All Overpass requests failed")


result = api.parse_json(fetch_overpass(query))

# Extract data grouped by motorway ref
data = []
for way in result.ways:
    # Get motorway name
    motorway_ref = way.tags.get("ref", "Unknown")
    coords = []

    for node in way.nodes:
        coords.append((node.lat, node.lon))

    for coord in coords:
        pt = Point(coord[0], coord[1])
        data.append({"motorway": motorway_ref, "way_id": way.id, "geometry": pt.wkt})

# Convert to DataFrame
df = pd.DataFrame(data)
print(df.head())

# Database connection (PostGIS inside Docker)

DB_HOST = os.getenv("PIPELINE_DB_HOST", "localhost")
DB_PORT = os.getenv("PIPELINE_DB_PORT", "5432")
DB_USER = os.getenv("POSTGRES_USER")
DB_PASSWORD = os.getenv("POSTGRES_PASSWORD")
DB_NAME = os.getenv("POSTGRES_DBNAME")

# Send inserts in batches: one round trip per row takes hours on a remote database
engine = create_engine(
    f"postgresql://{DB_USER}:{DB_PASSWORD}@{DB_HOST}:{DB_PORT}/{DB_NAME}",
    executemany_mode="values_plus_batch",
    executemany_batch_page_size=1000,
)
print("engine setup")

# Create table (if not exists)
with engine.connect() as conn:
    conn.execute(text("CREATE EXTENSION IF NOT EXISTS postgis;"))
    print("Connected and PostGIS setup")

    conn.execute(
        text("""
        CREATE TABLE IF NOT EXISTS motorways (
            id SERIAL PRIMARY KEY,
            motorway TEXT,
            way_id BIGINT,
            geom GEOMETRY(Point, 4326)
        );
    """)
    )
    # Lets the API find the nearest point without measuring the distance to all of them
    conn.execute(
        text(
            "CREATE INDEX IF NOT EXISTS motorways_geom_idx ON motorways USING GIST (geom);"
        )
    )
    conn.commit()
    print("Motorway table created")

# Insert Data into Postgres
insert_query = text("""
    INSERT INTO motorways (motorway, way_id, geom)
    VALUES (:motorway, :way_id, ST_GeomFromText(:geometry, 4326));
""")

# Replace existing data so re-runs don't duplicate rows (same transaction as the inserts)
with engine.connect() as conn:
    conn.execute(text("TRUNCATE motorways RESTART IDENTITY;"))
    conn.execute(insert_query, data)
    conn.commit()

print("Motorway data stored in PostGIS!")
