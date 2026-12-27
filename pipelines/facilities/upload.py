import json
import psycopg2
import re
import os
from dotenv import load_dotenv

dotenv_path = os.path.join(os.path.dirname(__file__), "..", "..", ".env")
load_dotenv(dotenv_path)


def normalize_location(location):
    """Normalizes location names by removing underscores and extra spaces."""
    return re.sub(r"_+", " ", location).strip()


def places_at(station, places):
    """
    Picks out what's at a service station from everything listed for that services.

    Some entries are for one side of the road, like "and southbound: LEON, SPAR". Those only
    belong to the services on that side.
    """
    found = []
    for place in places:
        one_sided = re.match(r"(?:and )?(?:[a-z]+-)?([a-z]+bound): (.*)", place)
        if not one_sided:
            found.append(place)
        elif station.lower().endswith(" " + one_sided[1]):
            found.extend(one_sided[2].split(", "))
    return found


def load_and_store_facilities(json_file, conn_params):
    """
    Loads facility data, matches it to the service stations, and stores it in the database.
    """
    try:
        with open(json_file, "r") as f:
            data = json.load(f)
    except FileNotFoundError:
        print(f"Error: File '{json_file}' not found.")
        return
    except json.JSONDecodeError:
        print(f"Error: Invalid JSON format in '{json_file}'.")
        return

    conn = None
    cursor = None
    try:
        conn = psycopg2.connect(**conn_params)
        cursor = conn.cursor()

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS facilities (
                location VARCHAR(255) REFERENCES service_stations(name),
                facility_type VARCHAR(255),
                facility_name VARCHAR(255),
                PRIMARY KEY (location, facility_type, facility_name)
            );
        """)

        conn.commit()

        # Replace existing data in one transaction so re-runs don't leave stale rows
        cursor.execute("DELETE FROM facilities;")

        by_name = {normalize_location(name): value for name, value in data.items()}
        cursor.execute("SELECT name FROM service_stations;")
        for (station,) in cursor.fetchall():
            # Both sides of the road are listed together
            name = re.sub(r" (North|South|East|West)bound$", "", station)
            facilities = by_name.get(normalize_location(name))
            if not facilities:
                print(f"Warning: No facilities listed for '{station}'.")
                continue

            for facility_type, places in facilities.items():
                for facility_name in places_at(station, places):
                    cursor.execute(
                        """
                        INSERT INTO facilities (location, facility_type, facility_name)
                        VALUES (%s, %s, %s)
                        ON CONFLICT DO NOTHING;
                    """,
                        (station, facility_type, facility_name),
                    )

        conn.commit()
        print("Facilities data loaded and stored successfully.")

    except psycopg2.Error as e:
        print(f"Error: Database operation failed: {e}")
        if conn:
            conn.rollback()
        raise
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()


DB_HOST = os.getenv("PIPELINE_DB_HOST", "localhost")
DB_PORT = os.getenv("PIPELINE_DB_PORT", "5432")
DB_USER = os.getenv("POSTGRES_USER")
DB_PASSWORD = os.getenv("POSTGRES_PASSWORD")
DB_NAME = os.getenv("POSTGRES_DBNAME")
DB_SSLMODE = os.getenv("POSTGRES_SSLMODE", "disable")

if __name__ == "__main__":
    json_file = "facilities.json"
    conn_params = {
        "host": DB_HOST,
        "port": DB_PORT,
        "user": DB_USER,
        "password": DB_PASSWORD,
        "dbname": DB_NAME,
        "sslmode": DB_SSLMODE,
    }

    load_and_store_facilities(json_file, conn_params)
