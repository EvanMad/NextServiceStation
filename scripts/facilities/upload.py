import json
import psycopg2
import re

def normalize_location(location):
    """Normalizes location names by removing underscores and extra spaces."""
    return re.sub(r'_+', ' ', location).strip()

def find_matching_location(location, cursor):
    """Finds the closest matching location in the database."""
    normalized_json_location = normalize_location(location)

    cursor.execute("SELECT name FROM service_stations;")
    db_locations = [row[0] for row in cursor.fetchall()]

    for db_location in db_locations:
        if normalize_location(db_location) == normalized_json_location:
            return db_location

    return None  # No exact match found after normalization

def load_and_store_facilities(json_file, conn_params):
    """
    Loads facility data, finds matching locations, and stores data in the database.
    """
    try:
        with open(json_file, 'r') as f:
            data = json.load(f)
    except FileNotFoundError:
        print(f"Error: File '{json_file}' not found.")
        return
    except json.JSONDecodeError:
        print(f"Error: Invalid JSON format in '{json_file}'.")
        return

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

        for location, facilities in data.items():
            db_location = find_matching_location(location, cursor)

            if db_location:
                for facility_type, facility_names in facilities.items():
                    for facility_name in facility_names:
                        try:
                            cursor.execute("""
                                INSERT INTO facilities (location, facility_type, facility_name)
                                VALUES (%s, %s, %s);
                            """, (db_location, facility_type, facility_name))
                            conn.commit()
                        except psycopg2.IntegrityError as e:
                            print(f"Warning: Skipping insertion for location '{db_location}', facility '{facility_name}'. Error: {e}")
                            conn.rollback()
                            conn.commit()

            else:
                print(f"Warning: No matching location found for '{location}'. Skipping facilities.")

        conn.commit()
        print("Facilities data loaded and stored successfully.")

    except psycopg2.Error as e:
        print(f"Error: Database operation failed: {e}")
        conn.rollback()
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

if __name__ == "__main__":
    json_file = "facilities.json"
    conn_params = {
        "host": "localhost",
        "user": "admin",
        "password": "admin123",
        "dbname": "gisdb",
        "sslmode": "disable"
    }

    load_and_store_facilities(json_file, conn_params)