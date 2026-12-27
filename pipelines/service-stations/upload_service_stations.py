import psycopg2
import csv
import os
from dotenv import load_dotenv

dotenv_path = os.path.join(os.path.dirname(__file__), "..", "..", ".env")
load_dotenv(dotenv_path)

DB_HOST = os.getenv("PIPELINE_DB_HOST", "localhost")
DB_PORT = os.getenv("PIPELINE_DB_PORT", "5432")
DB_USER = os.getenv("POSTGRES_USER")
DB_PASSWORD = os.getenv("POSTGRES_PASSWORD")
DB_NAME = os.getenv("POSTGRES_DBNAME")
DB_SSLMODE = os.getenv("POSTGRES_SSLMODE", "disable")

# Database connection settings
conn_params = {
    "host": DB_HOST,
    "port": DB_PORT,
    "user": DB_USER,
    "password": DB_PASSWORD,
    "dbname": DB_NAME,
    "sslmode": DB_SSLMODE,
}

# Connect to PostgreSQL database
conn = psycopg2.connect(**conn_params)
cursor = conn.cursor()

# Create the service_stations table with PostGIS geometry
cursor.execute("""
    CREATE TABLE IF NOT EXISTS service_stations (
        name TEXT PRIMARY KEY,
        geom GEOMETRY(Point, 4326),  -- PostGIS geometry column
        motorway TEXT
    )
""")

# Open and read the service_stations CSV file
with open("service_stations.csv", mode="r") as file:
    csv_reader = csv.DictReader(file)

    stations_data = []
    for row in csv_reader:
        try:
            name = row["name"]
            longitude = float(row["longitude"])
            latitude = float(row["latitude"])
            motorway = row["motorway"]

            cursor.execute(
                """
                INSERT INTO service_stations (name, geom, motorway)
                VALUES (%s, ST_SetSRID(ST_MakePoint(%s, %s), 4326), %s)
                ON CONFLICT (name) DO UPDATE
                SET geom = EXCLUDED.geom, motorway = EXCLUDED.motorway;
            """,
                (name, longitude, latitude, motorway),
            )

            stations_data.append((name, longitude, latitude, motorway))
        except ValueError as e:
            print(f"Error converting latitude or longitude for {row['name']}: {e}")
        except psycopg2.Error as e:
            print(f"Database error inserting data for {row['name']}: {e}")

conn.commit()
conn.close()

print("Data has been successfully imported with PostGIS geometry.")
