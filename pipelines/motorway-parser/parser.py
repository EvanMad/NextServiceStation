import overpy  # type: ignore
import pandas as pd
import psycopg2
from shapely.geometry import LineString, Point
from sqlalchemy import create_engine, text

print("beginning parser...")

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
    motorway_ref = way.tags.get("ref", "Unknown")  # Get motorway name (e.g., M1)
#     coords = [(node.lon, node.lat) for node in way.nodes]  # Convert to (lon, lat)
    coords = []

    for node in way.nodes:
        coords.append((node.lat, node.lon))
    print(coords[0])

#     if len(coords) > 1:  # Avoid single-point ways
#         pt = Point(coords[0][0],coords[0])  # Create LineString geometry
#         data.append({
#             "motorway": motorway_ref,
#             "way_id": way.id,
#             "geometry": pt.wkt  # Store as WKT (Well-Known Text)
#         })
    for coord in coords:
        pt = Point(coord[0], coord[1])
        data.append({
            "motorway": motorway_ref,
            "way_id": way.id,
            "geometry": pt.wkt
        })

# Convert to DataFrame
df = pd.DataFrame(data)
print(df.head())

# Database connection (PostGIS inside Docker)
DB_USER = "admin"
DB_PASSWORD = "admin123"
DB_NAME = "gisdb"
DB_HOST = "localhost"

engine = create_engine(f"postgresql://{DB_USER}:{DB_PASSWORD}@{DB_HOST}:5432/{DB_NAME}")
print("engine setup")

# Create table (if not exists)
with engine.connect() as conn:
    conn.execute(text("CREATE EXTENSION IF NOT EXISTS postgis;"))
    print("Connected and PostGIS setup")

    conn.execute(text("""
        CREATE TABLE IF NOT EXISTS motorways (
            id SERIAL PRIMARY KEY,
            motorway TEXT,
            way_id BIGINT,
            geom GEOMETRY(Point, 4326)
        );
    """))
    conn.commit()
    print("Motorway table created")

# **Insert Data into PostGIS**
insert_query = text("""
    INSERT INTO motorways (motorway, way_id, geom)
    VALUES (:motorway, :way_id, ST_GeomFromText(:geometry, 4326));
""")

# Insert each row from the DataFrame into the database
with engine.connect() as conn:
    for _, row in df.iterrows():
        conn.execute(insert_query, {
            "motorway": row["motorway"],
            "way_id": row["way_id"],
            "geometry": row["geometry"]
        })
    conn.commit()

print("Motorway data stored in PostGIS 🚀")
