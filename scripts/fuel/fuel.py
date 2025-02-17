import requests
import sqlite3
import json
from geopy.distance import geodesic


# List of retailers and their respective URLs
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

def scrape_JSON():
    # Initialize an empty list to store all the fuel price data
    all_fuel_data = []

    # Loop through the retailer URLs, fetch their data, and combine them
    for retailer, url in retailers.items():
        try:
            # Fetch the data from the URL
            response = requests.get(url)
            data = response.json()

            # Process the stations data for this retailer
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
                # Add this station's data to the combined list
                all_fuel_data.append(fuel_data)

        except Exception as e:
            print(f"Error fetching data from {retailer}: {e}")

    # Combine the data into a final JSON structure
    combined_data = {
        "last_updated": "01/12/2024 00:00:00",  # This can be dynamically set if needed
        "stations": all_fuel_data
    }

    # Print or save the combined JSON data
    with open('combined_fuel_prices.json', 'w') as outfile:
        json.dump(combined_data, outfile, indent=4)

    print("Combined fuel prices data has been saved to 'combined_fuel_prices.json'.")

def get_price(site_id, combined_data):
    
    for station in combined_data.get('stations', []):
        if station.get('site_id') == site_id:
            return station.get("prices")

def get_nearest_site(lat, lon, combined_data):
    """
    Finds the nearest site from the combined data based on user's latitude and longitude.

    Parameters:
        lat (float): Latitude of the user.
        long (float): Longitude of the user.
        combined_data (dict): The JSON data containing all station information.

    Returns:
        site_id (str) : site ID
    """
    try:
        # Ensure combined_data contains stations
        stations = combined_data.get("stations", [])
        if not stations:
            return {"error": "No stations found in the provided data."}

        user_location = (lat, lon)
        nearest_station = None
        shortest_distance = 999999

        # Iterate through all stations to find the closest
        for station in stations:
            station_lat = station.get("latitude")
            station_long = station.get("longitude")

            # Skip stations with missing location data
            if station_lat is None or station_long is None:
                continue

            station_location = (station_lat, station_long)
            distance = geodesic(user_location, station_location).kilometers

            if distance < shortest_distance:
                shortest_distance = distance
                nearest_station = station

        # If a nearest station is found, return its details
        if nearest_station:
            return nearest_station.get("site_id")
        else:
            return None

    except Exception as e:
        return {"error": str(e)}


def fill_sites(combined_data):
    conn = sqlite3.connect('../motorways.db')
    cursor = conn.cursor()
    
    cursor.execute("SELECT name, latitude, longitude FROM service_stations")
    stations = cursor.fetchall()  # Returns a list of tuples: (name, latitude, longitude)
    for station in stations:
        name = station[0]
        lat = station[1]
        lon = station[2]
        
        
        nearest_site_id = get_nearest_site(lat, lon, combined_data)
        if nearest_site_id:
            cursor.execute('''
                        UPDATE fuel_prices
                        SET site_id = ?
                        WHERE service_station_name = ?
                    ''', (nearest_site_id, name))

    conn.commit()
    conn.close()

def fill_price_data(combined_data):
    conn = sqlite3.connect('../motorways.db')
    cursor = conn.cursor()
    
    cursor.execute("SELECT site_id FROM fuel_prices")
    sites = cursor.fetchall()  # Returns a list of tuples: (name, latitude, longitude)
    for site in sites:
        site_id = site[0]
        
        
        prices = get_price(site_id, combined_data)
        if prices:
            cursor.execute('''
                        UPDATE fuel_prices
                        SET price_1 = ?, price_2 = ?
                        WHERE site_id = ?
                    ''', (prices.get('E10', 0), prices.get('B7', 0), site_id))

    conn.commit()
    conn.close()
            
if __name__ == "__main__":
    #scrape_JSON()

    with open("combined_fuel_prices.json", "r") as file:
        combined_data = json.load(file)
    
    fill_sites(combined_data)
    fill_price_data(combined_data)