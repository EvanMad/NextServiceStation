import psycopg2
import csv

# Database connection settings
conn_params = {
    "host": "localhost",
    "user": "admin",
    "password": "admin123",
    "dbname": "gisdb",
    "sslmode": "disable"
}

# Connect to PostgreSQL database
conn = psycopg2.connect(**conn_params)
cursor = conn.cursor()

# Create the service_stations table with PostGIS geometry
cursor.execute('''
    CREATE TABLE IF NOT EXISTS service_stations (
        name TEXT PRIMARY KEY,
        geom GEOMETRY(Point, 4326),  -- PostGIS geometry column
        motorway TEXT
    )
''')

# Create the fuel_prices table
cursor.execute('''
    CREATE TABLE IF NOT EXISTS fuel_prices (
        service_station_name TEXT,
        site_id TEXT DEFAULT NULL,
        price_1 REAL DEFAULT 0.0,
        price_2 REAL DEFAULT 0.0,
        FOREIGN KEY (service_station_name) REFERENCES service_stations(name)
    )
''')

# Open and read the service_stations CSV file
with open('service_stations.csv', mode='r') as file:
    csv_reader = csv.DictReader(file)

    stations_data = []
    for row in csv_reader:  # Iterate directly to format each point
        try: # added error handling
            name = row['name']
            longitude = float(row['longitude'])
            latitude = float(row['latitude'])
            motorway = row['motorway']

            cursor.execute("""
                INSERT INTO service_stations (name, geom, motorway)
                VALUES (%s, ST_SetSRID(ST_MakePoint(%s, %s), 4326), %s);
            """, (name, longitude, latitude, motorway))

            stations_data.append((name, longitude, latitude, motorway)) # keep this for fuel prices table
        except ValueError as e:
            print(f"Error converting latitude or longitude for {row['name']}: {e}")
        except psycopg2.Error as e:
            print(f"Database error inserting data for {row['name']}: {e}")

conn.commit()
conn.close()

print("Data has been successfully imported with PostGIS geometry.")