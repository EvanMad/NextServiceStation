import requests
import json
import psycopg2
from geopy import distance
import os
from dotenv import load_dotenv
from pydantic import BaseModel
from typing import Optional

# Load environment variables
dotenv_path = os.path.join(os.path.dirname(__file__), "..", "..", ".env")
load_dotenv(dotenv_path)

# Retailer URLs (same as before)
retailers = {
    "Applegreen UK": "https://applegreenstores.com/fuel-prices/data.json",
    "Ascona Group": "https://fuelprices.asconagroup.co.uk/newfuel.json",
    "Asda": "https://storelocator.asda.com/fuel_prices_data.json",
    "bp": "https://www.bp.com/en_gb/united-kingdom/home/fuelprices/fuel_prices_data.json",
    "Esso Tesco Alliance": "https://fuelprices.esso.co.uk/latestdata.json",
    "JET Retail UK": "https://jetlocal.co.uk/fuel_prices_data.json",
    "Karan Retail Ltd": "https://api2.krlmedia.com/integration/live_price/krl",
    "Morrisons": "https://www.morrisons.com/fuel-prices/fuel.json",
    "Moto": "https://moto-way.com/fuel-price/fuel_prices.json",
    "Motor Fuel Group": "https://fuel.motorfuelgroup.com/fuel_prices_data.json",
    "Rontec": "https://www.rontec-servicestations.co.uk/fuel-prices/data/fuel_prices_data.json",
    "Sainsbury’s": "https://api.sainsburys.co.uk/v1/exports/latest/fuel_prices_data.json",
    "SGN": "https://www.sgnretail.uk/files/data/SGN_daily_fuel_prices.json",
    "Shell": "https://www.shell.co.uk/fuel-prices-data.html",
    # "Tesco": "https://www.tesco.com/fuel_prices/fuel_prices_data.json"
}

# Service stations with no data
# These stations are known to have no data available from the CMA data
# This list was generated with the attached location-viewer
service_stations_nodata = [
    'Abington',
    'Burtonwood',
    'Charnock Richard',
    'Corley',
    'Fleet',
    'Gloucester',
    'Gordano',
    'Hartshead Moor',
    'Keele',
    'Leicester Forest East',
    'London Gateway',
    'Membury',
    'Newport Pagnell',
    'Oxford',
    'Rivington',
    'Skelton Lake',
    'Tebay',
    'Telford',
    'Warwick',
    'Woodall'
]

headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
    # 'Accept-Language': 'en-US,en;q=0.5',
    # 'Accept-Encoding': 'gzip, deflate, br',
    # 'Connection': 'keep-alive',
    # 'Upgrade-Insecure-Requests': '1',
    # 'Cache-Control': 'max-age=0',
}

# Define the data models for a geospatial point and a fuel pump
class Point(BaseModel):
    lat: float
    lon: float

class Pump(BaseModel):
    site_id : str
    price_1 : float
    price_2 : float
    location : Point
    brand : str

def connect_db():
    host = "localhost"
    user = os.getenv("POSTGRES_USER")
    password = os.getenv("POSTGRES_PASSWORD")
    dbname = os.getenv("POSTGRES_DBNAME")
    sslmode = os.getenv("POSTGRES_SSLMODE")

    conn_str = f"host={host} user={user} password={password} dbname={dbname} sslmode={sslmode}"

    if not all([host, user, password, dbname, sslmode]):
        raise ValueError("Missing one or more required PostgreSQL environment variables.")

    try:
        conn = psycopg2.connect(conn_str)
        return conn
    except psycopg2.Error as e:
        print(f"Error connecting to database: {e}")
        raise

def scrape():
    combined_data = []
    for retailer, url in retailers.items():
        try:
            response = requests.get(url, headers=headers)
            response.raise_for_status()
            data = response.json()
            # print(f"Data from {retailer}: {data}")

            stations = data['stations']
            for station in stations:
                station_data = {
                    # "name": station.get("name"),
                    "site_id": station.get("site_id"),
                    "lat" : station.get("location").get("latitude"),
                    "lon" : station.get("location").get("longitude"),
                    "price_1": station.get("prices").get("E10"),
                    "price_2": station.get("prices").get("B7"),
                    "brand": station.get("brand"),
                }
                combined_data.append(station_data)
            
            print(f"Data from {retailer} added successfully.")
                
        except requests.RequestException as e:
            print(f"Error fetching data from {retailer}: {e}")
        except json.JSONDecodeError as e:
            print(f"Error decoding JSON from {retailer}: {e}")
            
    return combined_data

def calculate_distance(pt0 : Point, pt1 : Point) -> float:
    try:        
        point1 = (pt0.lat, pt0.lon)
        point2 = (pt1.lat, pt1.lon)
        dist = distance.distance(point1, point2).km
        return dist
    except ValueError: # handles if the lat/long are not numeric
        print("Invalid latitude or longitude.  Must be numeric.")
        return None
    except Exception as e: # Catches other potential errors like type errors.
        print(f"An unexpected error occurred: {e}")
        return None

def TextToPoint(text: str) -> Point:
    try:
        text = text.replace("POINT(", "").replace(")", "")

        lon_str, lat_str = text.split()

        lat = float(lat_str)
        lon = float(lon_str)
        return Point(lat=lat, lon=lon)

    except (ValueError, AttributeError):
        raise ValueError("Invalid POINT format.  Expected POINT(lat lon).")

def find_lowest_distance(combined_data : dict, pt : Point) -> (Pump, float):
    shortest : float = 9999999.9
    closest_station : dict = {}
    for station in combined_data:
        lat = (station.get("lat"))
        lon = (station.get("lon"))

        if lat == 0.0 or lon == 0.0:
            continue

        station_pt : Point = Point(lat=lat, lon=lon)
        dist : float = calculate_distance(station_pt, pt)
        if dist < shortest:
            shortest = dist
            closest_station = station

    site_id = str(closest_station.get('site_id'))
    # print(f"{pt.lat}, {pt.lon} : {closest_station.get('lat')}, {closest_station.get('lon')} : {shortest}")
    if closest_station.get('price_1') is None:
        price_1 = 0.0
    else:
        price_1 = float(closest_station.get('price_1'))
    
    if closest_station.get('price_2') is None:
        price_2 = 0.0
    else:
        price_2 = float(closest_station.get('price_2'))
        
    station = Pump(
        site_id=site_id,
        price_1=price_1,
        price_2=price_2,
        location=Point(lat=closest_station.get('lat'), lon=closest_station.get('lon')),
        brand=closest_station.get('brand')
    )
    return station, shortest

def create_table() -> None:
    conn = connect_db()
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS fuel_prices (
            service_station_name TEXT,
            site_id TEXT DEFAULT NULL,
            price_1 REAL DEFAULT 0.0,
            price_2 REAL DEFAULT 0.0,
            brand TEXT DEFAULT NULL,
            distance REAL DEFAULT 0.0,
            FOREIGN KEY (service_station_name) REFERENCES service_stations(name)
        )
    ''')
    conn.commit()
    print("table created")

def drop_table() -> None:
    conn = connect_db()
    cursor = conn.cursor()
    cursor.execute('DROP TABLE IF EXISTS fuel_prices')
    conn.commit()
    print("table dropped")


if __name__ == "__main__":
    conn = connect_db()
    cursor = conn.cursor()
    drop_table()
    create_table()
    
    combined_data = scrape()
    with open("fuel_prices.json", "w") as f:
        json.dump(combined_data, f, indent=4)
    
    cursor.execute("SELECT name, ST_AsText(geom), motorway FROM service_stations")
    stations = cursor.fetchall()
    for station in stations:
        station_name = station[0]
        if station_name in service_stations_nodata:
            cursor.execute('''
                INSERT INTO fuel_prices (service_station_name, site_id, price_1, price_2, brand, distance)
                VALUES (%s, %s, %s, %s, %s, %s)
            ''', (station_name, '', 0.0, 0.0, '', 0.0)) 
        else:
            station_location = (TextToPoint(station[1]))
            
            fuel_station, dist = find_lowest_distance(combined_data, station_location)
            print("{0},{1}, {2},{3}, {4}".format(fuel_station.location.lat, fuel_station.location.lon, station_location.lat, station_location.lon, station_name))
                    
            cursor.execute('''
                INSERT INTO fuel_prices (service_station_name, site_id, price_1, price_2, brand, distance)
                VALUES (%s, %s, %s, %s, %s, %s)
            ''', (station_name, fuel_station.site_id, fuel_station.price_1, fuel_station.price_2, fuel_station.brand, dist))


    conn.commit()
    if conn:
        cursor.close()
        conn.close()