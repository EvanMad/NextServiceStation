import requests
import psycopg2
import json
from datetime import datetime, timedelta
from geopy import distance
import os
from dotenv import load_dotenv
from pydantic import BaseModel, ValidationError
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
    "Abington",
    "Burtonwood",
    "Charnock Richard",
    "Corley",
    "Fleet",
    "Gloucester",
    "Gordano",
    "Hartshead Moor",
    "Keele",
    "Leicester Forest East",
    "London Gateway",
    "Membury",
    "Newport Pagnell",
    "Oxford",
    "Rivington",
    "Skelton Lake",
    "Tebay",
    "Telford",
    "Warwick",
    "Woodall",
]

# Any further and it's a different garage, which happens when the feed with the right one is down.
# The furthest real match is Birchanger Green at 0.57km. The nearest wrong one is an Asda on the A5,
# 0.61km from Norton Canes.
MAX_DISTANCE_KM = 0.6

# Some retailers stopped updating their feed but left it online
MAX_FEED_AGE = timedelta(days=90)

headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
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
    site_id: str
    price_1: Optional[float] = 0.0
    price_2: Optional[float] = 0.0
    location: Point
    brand: Optional[str] = ""


def connect_db():
    host = "localhost"
    user = os.getenv("POSTGRES_USER")
    password = os.getenv("POSTGRES_PASSWORD")
    dbname = os.getenv("POSTGRES_DBNAME")
    sslmode = os.getenv("POSTGRES_SSLMODE")

    conn_str = (
        f"host={host} user={user} password={password} dbname={dbname} sslmode={sslmode}"
    )

    if not all([host, user, password, dbname, sslmode]):
        raise ValueError(
            "Missing one or more required PostgreSQL environment variables."
        )

    try:
        conn = psycopg2.connect(conn_str)
        return conn
    except psycopg2.Error as e:
        print(f"Error connecting to database: {e}")
        raise


def is_stale(last_updated: Optional[str], now: datetime) -> bool:
    try:
        updated = datetime.strptime(last_updated, "%d/%m/%Y %H:%M:%S")
    except (TypeError, ValueError):
        return False  # no date we can read, so give it the benefit of the doubt
    return now - updated > MAX_FEED_AGE


def parse_pumps(data: dict) -> list[Pump]:
    pumps = []
    for station in data["stations"]:
        try:
            pumps.append(
                Pump(
                    site_id=station["site_id"],
                    price_1=station["prices"].get("E10"),
                    price_2=station["prices"].get("B7"),
                    location=Point(
                        lat=station["location"]["latitude"],
                        lon=station["location"]["longitude"],
                    ),
                    brand=station.get("brand"),
                )
            )
        except (KeyError, TypeError, AttributeError, ValidationError) as e:
            print(f"Skipping a station we can't read: {type(e).__name__}")
    return pumps


def scrape() -> list[Pump]:
    combined_data = []
    for retailer, url in retailers.items():
        # One broken feed shouldn't cost us the others
        try:
            response = requests.get(url, headers=headers, timeout=30)
            response.raise_for_status()
            data = response.json()

            if is_stale(data.get("last_updated"), datetime.now()):
                print(f"Skipping {retailer}: last updated {data['last_updated']}")
                continue

            pumps = parse_pumps(data)
            combined_data.extend(pumps)
            print(f"Data from {retailer} added successfully: {len(pumps)} stations.")

        except requests.RequestException as e:
            print(f"Error fetching data from {retailer}: {e}")
        except (ValueError, KeyError, TypeError, AttributeError) as e:
            print(f"Error reading data from {retailer}: {type(e).__name__}: {e}")

    return combined_data


def calculate_distance(pt0: Point, pt1: Point) -> float:
    try:
        point1 = (pt0.lat, pt0.lon)
        point2 = (pt1.lat, pt1.lon)
        dist = distance.distance(point1, point2).km
        return dist
    except ValueError:  # handles if the lat/long are not numeric
        print("Invalid latitude or longitude.  Must be numeric.")
        return None
    except Exception as e:  # Catches other potential errors like type errors.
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


def find_pump(
    combined_data: list[Pump], pt: Point
) -> tuple[Optional[Pump], Optional[float]]:
    """The pump at this location, or None if the nearest is too far away to be there."""
    shortest: float = MAX_DISTANCE_KM
    closest_pump: Optional[Pump] = None
    for pump in combined_data:
        if pump.location.lat == 0.0 or pump.location.lon == 0.0:
            continue

        dist = calculate_distance(pump.location, pt)
        if dist is not None and dist <= shortest:
            shortest = dist
            closest_pump = pump

    return closest_pump, shortest if closest_pump else None


def create_table(cursor) -> None:
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS fuel_prices (
            service_station_name TEXT,
            site_id TEXT DEFAULT NULL,
            price_1 REAL DEFAULT 0.0,
            price_2 REAL DEFAULT 0.0,
            brand TEXT DEFAULT NULL,
            distance REAL DEFAULT 0.0,
            FOREIGN KEY (service_station_name) REFERENCES service_stations(name)
        )
    """)


def save_prices(conn, pumps: list[Pump]) -> None:
    """Swaps in the new prices all at once, so the API never sees a missing or half-full table."""
    with conn, conn.cursor() as cursor:
        create_table(cursor)
        cursor.execute("DELETE FROM fuel_prices")
        cursor.execute("SELECT name, ST_AsText(geom) FROM service_stations")
        for name, geom in cursor.fetchall():
            pump, dist = None, None
            if name not in service_stations_nodata:
                pump, dist = find_pump(pumps, TextToPoint(geom))
                print(
                    f"{name}: {f'{pump.brand}, {dist:.2f}km' if pump else 'no pump found'}"
                )

            cursor.execute(
                """
                INSERT INTO fuel_prices (service_station_name, site_id, price_1, price_2, brand, distance)
                VALUES (%s, %s, %s, %s, %s, %s)
            """,
                (
                    name,
                    pump.site_id if pump else "",
                    (pump.price_1 if pump else None) or 0.0,
                    (pump.price_2 if pump else None) or 0.0,
                    pump.brand if pump else "",
                    dist or 0.0,
                ),
            )


if __name__ == "__main__":
    # Fetch everything before touching the database
    pumps = scrape()
    if not pumps:
        raise SystemExit("No fuel prices found, so keeping the ones we have.")

    with open("fuel_prices.json", "w") as f:
        json.dump([pump.model_dump() for pump in pumps], f, indent=4)

    conn = connect_db()
    try:
        save_prices(conn, pumps)
    finally:
        conn.close()
