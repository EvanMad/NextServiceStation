import requests
from bs4 import BeautifulSoup
import csv


def scrape_uk_service_stations_with_coordinates():
    """
    Scrape UK motorway service stations from Wikipedia, including their names, motorways, URLs, and coordinates.

    Returns:
    List of dictionaries containing service station names, associated motorways, URLs, latitude, and longitude.
    """
    # Wikipedia page URL for UK motorway service areas
    main_url = "https://en.wikipedia.org/wiki/List_of_motorway_service_areas_in_the_United_Kingdom"

    try:
        # Send a request to the main Wikipedia page
        response = requests.get(
            main_url, headers={"User-Agent": "Mozilla/5.0"}, timeout=30
        )
        response.raise_for_status()

        # Parse the HTML content
        soup = BeautifulSoup(response.text, "html.parser")

        # Find the main table with service stations
        table = soup.find("table", class_="wikitable")

        # List to store service station information
        service_stations = []

        # Skip the header row
        rows = table.find_all("tr")[1:]

        for row in rows:
            columns = row.find_all("td")

            # Ensure the row has enough columns
            if len(columns) >= 3:
                # Extract service station name and motorways
                name = columns[1].get_text(strip=True)
                motorways = columns[3].get_text(strip=True)

                # Extract the link if available
                link_tag = columns[1].find("a")
                url = (
                    f"https://en.wikipedia.org{link_tag['href']}"
                    if link_tag and "href" in link_tag.attrs
                    else None
                )

                # Initialize station data
                service_station = {
                    "name": name,
                    "motorways": motorways,
                    "url": url,
                    "latitude": None,
                    "longitude": None,
                }

                # If a URL is available, scrape the coordinates from the page
                if url:
                    coords = scrape_coordinates_from_page(url)
                    if coords:
                        service_station["latitude"], service_station["longitude"] = (
                            coords
                        )

                service_stations.append(service_station)

        return service_stations

    except requests.RequestException as e:
        print(f"Error fetching the main webpage: {e}")
        return []
    except Exception as e:
        print(f"An unexpected error occurred: {e}")
        return []


def scrape_coordinates_from_page(url):
    """
    Scrape the coordinates from the infobox of a Wikipedia page.

    Args:
    url (str): The URL of the Wikipedia page.

    Returns:
    tuple or None: The coordinates as a tuple (latitude, longitude) if found, else None.
    """
    try:
        # Send a request to the service station's Wikipedia page
        response = requests.get(url, headers={"User-Agent": "Mozilla/5.0"}, timeout=30)
        response.raise_for_status()

        # Parse the HTML content
        soup = BeautifulSoup(response.text, "html.parser")

        # Try multiple possible selectors
        selectors = [
            "span.geo-dec",  # Original selector
            "span.geo",  # Alternative geo class
            "span.coordinates",  # Another potential class
        ]

        for selector in selectors:
            coord_span = soup.select_one(selector)
            if coord_span:
                coords = coord_span.get_text(strip=True)
                coords = convert_to_decimal(coords)
                print(coords)
                return coords

        # If no coordinates found, print the entire page source for manual inspection
        print(f"No coordinates found on page: {url}")
        return None

    except requests.RequestException as e:
        print(f"FAILED ON: {url}: {e}")
        return None
    except Exception as e:
        print(f"An unexpected error occurred while scraping {url}: {e}")
        return None


def convert_to_decimal(coords_str):
    """
    Convert coordinates in DMS format (degrees, minutes, seconds) to decimal format.

    Args:
    coords_str (str): The coordinates string in the format "xx°yy'zz" or "xx°yy.SS" etc.

    Returns:
    tuple: A tuple (latitude, longitude).
    """
    # Remove the degree symbol (°) from the coordinates
    coords_str = coords_str.replace("°", "")

    # Split the input string by space to separate latitude and longitude
    lat_str, lon_str = coords_str.split()

    # Convert latitude
    lat_value, lat_direction = (
        float(lat_str[:-1]),
        lat_str[-1],
    )  # Remove the last character (N/S)
    if lat_direction == "S":
        lat_value = -lat_value  # Negative for South

    # Convert longitude
    lon_value, lon_direction = (
        float(lon_str[:-1]),
        lon_str[-1],
    )  # Remove the last character (E/W)
    if lon_direction == "W":
        lon_value = -lon_value  # Negative for West

    # Return as a tuple (latitude, longitude)
    return (lat_value, lon_value)


if __name__ == "__main__":
    stations = scrape_uk_service_stations_with_coordinates()
    if not stations:
        raise SystemExit("No service stations found, so keeping the list we have.")

    # Specify the CSV file name
    csv_file = "service_stations.csv"

    # Open the file in write mode and create a CSV writer
    with open(csv_file, mode="w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(
            file, fieldnames=["name", "latitude", "longitude", "motorway"]
        )

        # Write the header to the CSV file
        writer.writeheader()

        # Write each station's data
        for station in stations:
            writer.writerow(
                {
                    "name": station["name"],
                    "latitude": station["latitude"],
                    "longitude": station["longitude"],
                    "motorway": station["motorways"],
                }
            )

    print(f"Data written to {csv_file}")
