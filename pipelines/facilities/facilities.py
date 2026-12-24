import requests
import json
from bs4 import BeautifulSoup


def get_services_info(url):
    try:
        response = requests.get(url, timeout=30)

        if response.status_code == 200:
            soup = BeautifulSoup(response.text, "html.parser")

            catering_header = soup.find("b", string="Catering: ")
            catering_options = []
            if catering_header:
                catering_list_items = catering_header.find_next_siblings("span")
                catering_options = [item.text.strip() for item in catering_list_items]

            shops_header = soup.find("b", string="Shops: ")
            shops_options = []
            if shops_header:
                shops_list_items = shops_header.find_next_siblings("span")
                shops_options = [item.text.strip() for item in shops_list_items]

            combined_data = {}
            if catering_options:
                combined_data["restaurants"] = catering_options
            else:
                combined_data["restaurants"] = []
            if shops_options:
                combined_data["shops"] = shops_options
            else:
                combined_data["shops"] = []
            return combined_data

        else:
            print(
                f"Failed to retrieve the webpage. Status code: {response.status_code}"
            )
            return None

    except requests.exceptions.RequestException as e:
        print(f"Error fetching URL: {e}")
        return None
    except Exception as e:
        print(f"An unexpected error occurred: {e}")
        return None


# TODO: Collect names of service stations from DB instead of hardcoding
stations = [
    "Abington",
    "Annandale_Water",
    "Baldock",
    "Beaconsfield",
    "Birch",
    "Birchanger_Green",
    "Blackburn_with_Darwen",
    "Bothwell",
    "Bridgwater",
    "Burton-in-Kendal",
    "Burtonwood",
    "Cardiff_Gate",
    "Cardiff_West",
    "Charnock_Richard",
    "Cherwell_Valley",
    "Chester",
    "Chieveley",
    "Clacket_Lane",
    "Cobham",
    "Corley",
    "Cullompton",
    "Donington_Park",
    "Durham",
    "Exeter",
    "Ferrybridge",
    "Fleet",
    "Frankley",
    "Gloucester",
    "Gordano",
    "Grantham_North",
    "Gretna_Green",
    "Hamilton",
    "Hartshead_Moor",
    "Heston",
    "Hilton_Park",
    "Hopwood_Park",
    "Keele",
    "Killington_Lake",
    "Kinross",
    "Knutsford",
    "Lancaster_(Forton)",
    "Leicester_Forest_East",
    "Leigh_Delamere",
    "London_Gateway",
    "Magor",
    "Maidstone",
    "Medway",
    "Membury",
    "Newport_Pagnell",
    "Northampton",
    "Norton_Canes",
    "Oxford",
    "Pease_Pottage",
    "Reading",
    "Rivington",
    "Rownhams",
    "Sandbach",
    "Sarn_Park",
    "Scotch_Corner",
    "Sedgemoor",
    "Severn_View",
    "Skelton_Lake",
    "South_Mimms",
    "Southwaite",
    "Stafford",
    "Stirling",
    "Strensham",
    "Swansea",
    "Tamworth",
    "Taunton_Deane",
    "Tebay",
    "Telford",
    "Thurrock",
    "Tibshelf",
    "Toddington",
    "Trowell",
    "Warwick",
    "Watford_Gap",
    "Wetherby",
    "Winchester",
    "Woodall",
    "Woolley_Edge",
]

base_url = "https://motorwayservices.uk/"

if __name__ == "__main__":
    # Start from what we have, so a page that fails to load keeps its last known facilities
    try:
        with open("facilities.json") as f:
            all_stations_data = json.load(f)
    except FileNotFoundError:
        all_stations_data = {}

    i = 0
    for station in stations:
        url = base_url + station
        station_data = get_services_info(url)
        if station_data:
            all_stations_data[station] = station_data
        i += 1
        print(f"Completed {station}, index: {i}")
    print(len(all_stations_data))

    with open("facilities.json", "w") as f:
        json.dump(all_stations_data, f, indent=4)
    print("All restaurant and shop information saved to facilities.json")
