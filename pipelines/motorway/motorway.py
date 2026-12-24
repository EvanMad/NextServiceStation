import overpy  # type: ignore
import pandas as pd
from shapely.geometry import Point
from sqlalchemy import create_engine, text
import os
from dotenv import load_dotenv

dotenv_path = os.path.join(os.path.dirname(__file__), "..", "..", ".env")
load_dotenv(dotenv_path)
print("Motorway data pipeline running...")

# Initialize Overpass API
api = overpy.Overpass()

# Query motorways in the UK
query = """
[out:json];
way[highway=motorway](50.0, -6.0, 56.0, 2.0); // Bounding box for the UK
out body;
>;
out skel qt;
"""
result = api.query(query)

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

DB_HOST = "localhost"
DB_USER = os.getenv("POSTGRES_USER")
DB_PASSWORD = os.getenv("POSTGRES_PASSWORD")
DB_NAME = os.getenv("POSTGRES_DBNAME")

engine = create_engine(f"postgresql://{DB_USER}:{DB_PASSWORD}@{DB_HOST}:5432/{DB_NAME}")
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

# Insert each row from the DataFrame into the database
with engine.connect() as conn:
    for _, row in df.iterrows():
        conn.execute(
            insert_query,
            {
                "motorway": row["motorway"],
                "way_id": row["way_id"],
                "geometry": row["geometry"],
            },
        )
    conn.commit()

print("Motorway data stored in PostGIS!")
