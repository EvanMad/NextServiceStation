import csv
import io
import os
import re
from typing import NamedTuple, Optional

import psycopg2
import requests
from dotenv import load_dotenv

# Load environment variables
dotenv_path = os.path.join(os.path.dirname(__file__), "..", "..", ".env")
load_dotenv(dotenv_path)

# Every garage in the UK, which by law must report a new price within 30 minutes.
# GOV.UK updates this file twice a day, and it doesn't need an account.
FUEL_FINDER_URL = "https://www.fuel-finder.service.gov.uk/internal/v1.0.2/csv/get-latest-fuel-prices-csv"

# Which garage is at each service station. See README.md for how it was made.
FORECOURTS_CSV = os.path.join(os.path.dirname(__file__), "forecourts.csv")


class Pump(NamedTuple):
    site_id: str
    brand: str
    price_1: Optional[float]  # E10 petrol
    price_2: Optional[float]  # B7 diesel


def connect_db():
    host = os.getenv("PIPELINE_DB_HOST", "localhost")
    port = os.getenv("PIPELINE_DB_PORT", "5432")
    user = os.getenv("POSTGRES_USER")
    password = os.getenv("POSTGRES_PASSWORD")
    dbname = os.getenv("POSTGRES_DBNAME")
    sslmode = os.getenv("POSTGRES_SSLMODE")

    conn_str = (
        f"host={host} port={port} user={user} password={password} "
        f"dbname={dbname} sslmode={sslmode}"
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


def download() -> str:
    response = requests.get(FUEL_FINDER_URL, timeout=60)
    response.raise_for_status()
    return response.content.decode("utf-8-sig")


def parse_price(text: str) -> Optional[float]:
    """Pence per litre, or None if there isn't one or it's a typo, like pounds."""
    try:
        price = float(text)
    except ValueError:
        return None
    return price if 50 < price < 500 else None


def parse_pumps(text: str) -> dict[str, Pump]:
    """Every garage that's open, by its site_id."""
    pumps = {}
    for row in csv.DictReader(io.StringIO(text)):
        closed = (
            row["forecourts.temporary_closure"],
            row["forecourts.permanent_closure"],
        )
        if "true" in [value.lower() for value in closed]:
            continue
        pump = Pump(
            site_id=row["forecourts.node_id"],
            brand=row["forecourts.brand_name"].strip(),
            price_1=parse_price(row["forecourts.fuel_price.E10"]),
            price_2=parse_price(row["forecourts.fuel_price.B7S"]),
        )
        pumps[pump.site_id] = pump
    return pumps


def load_forecourts() -> dict[str, str]:
    """The site_id of the garage at each service station."""
    with open(FORECOURTS_CSV) as f:
        return {row["service_station"]: row["site_id"] for row in csv.DictReader(f)}


def find_pump(
    station: str, forecourts: dict[str, str], pumps: dict[str, Pump]
) -> Optional[Pump]:
    """The garage at a service station, or None if we don't have a price for it.

    Services with a garage on each side of the road are listed as "Birch Eastbound" and
    "Birch Westbound". If we're only asked about "Birch", we can't tell which side they'll
    use, so give the dearer one rather than promise a price they can't get.
    """
    if station in forecourts:
        site_ids = [forecourts[station]]
    else:
        site_ids = [
            site_id
            for name, site_id in forecourts.items()
            if re.sub(r" (North|South|East|West)bound$", "", name) == station
        ]
    found = [pumps[site_id] for site_id in site_ids if site_id in pumps]
    priced = [pump for pump in found if pump.price_1 or pump.price_2]
    return max(
        priced, key=lambda pump: (pump.price_1 or 0, pump.price_2 or 0), default=None
    )


def upload(conn, pumps: dict[str, Pump]) -> None:
    forecourts = load_forecourts()
    cursor = conn.cursor()
    cursor.execute("SELECT name FROM service_stations ORDER BY name")
    stations = [row[0] for row in cursor.fetchall()]

    found = {}
    for station in stations:
        pump = find_pump(station, forecourts, pumps)
        if pump:
            found[station] = pump
        else:
            print(f"No fuel price for {station}")

    # Something is wrong with the file, so keep the prices we have
    if len(found) < len(stations) / 2:
        raise RuntimeError(
            f"Only found prices for {len(found)} of {len(stations)} service stations"
        )

    # In one transaction, so there are never no prices
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS fuel_prices (
            service_station_name TEXT,
            site_id TEXT DEFAULT NULL,
            price_1 REAL DEFAULT 0.0,
            price_2 REAL DEFAULT 0.0,
            brand TEXT DEFAULT NULL,
            FOREIGN KEY (service_station_name) REFERENCES service_stations(name)
        )
    """)
    cursor.execute("DELETE FROM fuel_prices")
    for station, pump in found.items():
        cursor.execute(
            """
            INSERT INTO fuel_prices (service_station_name, site_id, price_1, price_2, brand)
            VALUES (%s, %s, %s, %s, %s)
        """,
            (station, pump.site_id, pump.price_1, pump.price_2, pump.brand),
        )
    conn.commit()
    print(f"Stored fuel prices for {len(found)} of {len(stations)} service stations")


if __name__ == "__main__":
    pumps = parse_pumps(download())
    conn = connect_db()
    try:
        upload(conn, pumps)
    finally:
        conn.close()
