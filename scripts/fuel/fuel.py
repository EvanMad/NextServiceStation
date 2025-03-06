import requests
import json
import psycopg2
from geopy.distance import geodesic
import os
from dotenv import load_dotenv
from pydantic import BaseModel
from typing import Optional
import argparse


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
    "Tesco": "https://www.tesco.com/fuel_prices/fuel_prices_data.json"
}

class Point(BaseModel):
    lat: float
    lon: float

class FuelStation(BaseModel):
    service_station_name: str
    site_id : str
    price_1 : float
    price_2 : float

class ServiceStation(BaseModel):
    name : str
    wkt : str
    motorway : str
    pt : Optional[Point]

def calculate_distance(pt0 : Point, pt1 : Point) -> float:
    try:
        # Wires are absolutley crossed here lol it's so stupid
        point1 = (pt0.lat, pt0.lon)
        point2 = (pt1.lon, pt1.lat)
        distance = geodesic(point1, point2).km
        return distance
    except ValueError: # handles if the lat/long are not numeric
        print("Invalid latitude or longitude.  Must be numeric.")
        return None
    except Exception as e: # Catches other potential errors like type errors.
        print(f"An unexpected error occurred: {e}")
        return None


def TextToPoint(text: str) -> Point:
    try:
        text = text.replace("POINT(", "").replace(")", "")

        lat_str, lon_str = text.split()

        lat = float(lat_str)
        lon = float(lon_str)

        return Point(lat=lat, lon=lon)

    except (ValueError, AttributeError):
        raise ValueError("Invalid POINT format.  Expected POINT(lat lon).")


def create_table() -> None:
    conn = connect_db()
    cursor = conn.cursor()
    # Create the fuel_prices table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS fuel_prices (
            service_station_name TEXT UNIQUE,
            site_id TEXT DEFAULT NULL,
            price_1 REAL DEFAULT 0.0,
            price_2 REAL DEFAULT 0.0,
            FOREIGN KEY (service_station_name) REFERENCES service_stations(name)
        )
    ''')
    conn.commit()
    print("table created")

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

def scrape_JSON() -> None:
    all_fuel_data = []
    for retailer, url in retailers.items():
        try:
            response = requests.get(url)
            data = response.json()
            for station in data.get('stations', []):
                fuel_data = {
                    "retailer": retailer,
                    "site_id": station.get("site_id"),
                    "brand": station.get("brand"),
                    "address": station.get("address"),
                    "postcode": station.get("postcode"),
                    "latitude": station.get("location", {}).get("latitude"),
                    "longitude": station.get("location", {}).get("longitude"),
                    "prices": station.get("prices", {})
                }
                all_fuel_data.append(fuel_data)
        except Exception as e:
            print(f"Error fetching data from {retailer}: {e}")

    combined_data = {
        "last_updated": "01/12/2024 00:00:00",  # Or make this dynamic
        "stations": all_fuel_data
    }

    with open('combined_fuel_prices.json', 'w') as outfile:
        json.dump(combined_data, outfile, indent=4)
    print("Combined fuel prices data saved to 'combined_fuel_prices.json'.")


def get_price(site_id : str, combined_data : dict):
    for station in combined_data.get('stations', []):
        if station.get('site_id') == site_id:
            return station.get("prices")
    return None


def fill_sites(combined_data: dict):
    conn = connect_db()
    cursor = conn.cursor()

    cursor.execute("SELECT name, ST_AsText(geom), motorway FROM service_stations")
    stations = cursor.fetchall()
    for s in stations:
        station: ServiceStation = ServiceStation(name=s[0], wkt=s[1], motorway=s[2], pt=None)
        station.pt = TextToPoint(station.wkt)
        closest_fuel: FuelStation = find_lowest_distance(combined_data, station.pt)

        cursor.execute('''
            INSERT INTO fuel_prices (service_station_name, site_id, price_1, price_2)
            VALUES (%s, %s, %s, %s)
            ON CONFLICT (service_station_name) DO UPDATE
            SET site_id = EXCLUDED.site_id,
                price_1 = EXCLUDED.price_1,
                price_2 = EXCLUDED.price_2;
        ''', (station.name, closest_fuel.site_id, closest_fuel.price_1, closest_fuel.price_2))

        print("Writing {0} for {1}".format(station.name, closest_fuel.site_id))

    conn.commit()

    if conn:
        cursor.close()
        conn.close()

def find_lowest_distance(combined_data : dict, pt : Point) -> FuelStation:
    shortest : int = 9999999
    closest_station : FuelStation = None
    for station in combined_data.get('stations', []):
        lat = (station.get("latitude"))
        lon = (station.get("longitude"))

        if lat == 0.0 or lon == 0.0:
            continue

        station_pt : Point = Point(lat=lat, lon=lon)
        distance : float = calculate_distance(station_pt, pt)
        if distance < shortest:
            shortest = distance
            closest_station = station

    site_id = str(closest_station.get('site_id'))
    price_1 = float(closest_station.get('prices').get('E10'))
    price_2 = float(closest_station.get('prices').get('B7'))
    ss = FuelStation(
        service_station_name="test",
        site_id=site_id,
        price_1=price_1,
        price_2=price_2
    )
    return ss


def main():
    parser = argparse.ArgumentParser(description="Fuel price scraping and database management.")
    parser.add_argument("--scrape", action="store_true", help="Scrape fuel prices from retailers.")
    parser.add_argument("--fill", action="store_true", help="Fill/update fuel prices in the database.")
    parser.add_argument("--create", action="store_true", help="Create the fuel_prices table if it doesn't exist.")

    args = parser.parse_args()

    if args.create:
        create_table()

    if args.scrape:
        scrape_JSON()

    if args.fill:
        try:
            with open("combined_fuel_prices.json", "r") as file:
                combined_data = json.load(file)
            fill_sites(combined_data)
        except FileNotFoundError:
            print("Error: combined_fuel_prices.json not found. Run --scrape first.")
        except json.JSONDecodeError:
            print("Error: combined_fuel_prices.json is not valid JSON.")
        except Exception as e:
            print(f"An unexpected error occured during the fill process: {e}")

if __name__ == "__main__":
    main()