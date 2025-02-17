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

# Create the service_stations table (if not exists)
cursor.execute('''
    CREATE TABLE IF NOT EXISTS service_stations (
        name TEXT PRIMARY KEY,
        latitude REAL,
        longitude REAL,
        motorway TEXT
    )
''')

# Create the fuel_prices table (if not exists)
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
    csv_reader = csv.DictReader(file)  # Read the CSV into a dictionary

    # Prepare a list of rows to insert into the service_stations table
    stations_data = [
        (
            row['name'],
            float(row['latitude']),
            float(row['longitude']),
            row['motorway']
        )
        for row in csv_reader
    ]

# Insert the data into the service_stations table
cursor.executemany('''
    INSERT INTO service_stations (name, latitude, longitude, motorway)
    VALUES (%s, %s, %s, %s)
''', stations_data)

# Prepare default data for the fuel_prices table (all prices set to 0.0)
fuel_prices_data = [
    (station[0], 0.0, 0.0)  # Insert 0.0 for both price_1 and price_2
    for station in stations_data
]

# Insert the data into the fuel_prices table
cursor.executemany('''
    INSERT INTO fuel_prices (service_station_name, price_1, price_2)
    VALUES (%s, %s, %s)
''', fuel_prices_data)

# Commit changes and close the connection
conn.commit()
conn.close()

print("Data has been pulled from CSV and inserted into the PostgreSQL database successfully.")
