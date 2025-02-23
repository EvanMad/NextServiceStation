import requests
from lxml import html
import json

def get_services_info(url, mode="full"):
    try:
        response = requests.get(url)
        response.raise_for_status()

        tree = html.fromstring(response.content)
        restaurant_xpath = "/html/body/div[1]/section/article/div/div/p[3]/span[1]"
        shops_xpath = "/html/body/div[1]/section/article/div/div/p[3]/span[2]"

        restaurant_elements = tree.xpath(restaurant_xpath)
        shops_elements = tree.xpath(shops_xpath)

        restaurant_data = None
        shops_data = None

        if restaurant_elements:
            restaurant_content = restaurant_elements[0].text_content().strip()
            restaurant_info = restaurant_content.replace("Catering: on both sides:\xa0", "").replace("and southbound only:","southbound only:").replace("northbound only:","northbound only:").replace("Catering: ", "") #Remove Catering:
            parts = restaurant_info.split("Goplus ")

            both_sides = parts[0].strip().split(", ") if parts[0].strip() else []

            northbound = []
            southbound = []

            for part in parts[1:]:
                if "northbound only:" in part:
                    northbound_str = part.split("northbound only:")[1].strip()
                    northbound = northbound_str.split(", ") if northbound_str else []
                elif "southbound only:" in part:
                    southbound_str = part.split("southbound only:")[1].strip()
                    southbound = southbound_str.split(", ") if southbound_str else []

            if mode == "full":
                restaurant_data = {
                    "both_sides": both_sides,
                    "northbound_only": northbound,
                    "southbound_only": southbound,
                }
            elif mode == "lite":
                all_restaurants = both_sides + northbound + southbound
                restaurant_data = {"restaurants": all_restaurants}

        if shops_elements:
            shops_content = shops_elements[0].text_content().strip()
            shops_info = shops_content.replace("Shops: ", "")
            shops_data = {"shops": shops_info.split(", ")}

        if restaurant_data or shops_data:
            combined_data = {}
            if restaurant_data:
                combined_data.update(restaurant_data)
            if shops_data:
                combined_data.update(shops_data)
            return combined_data
        else:
            return None

    except requests.exceptions.RequestException as e:
        print(f"Error fetching URL: {e}")
        return None
    except Exception as e:
        print(f"An unexpected error occurred: {e}")
        return None

stations = [
    "Abington", "Annandale_Water", "Baldock", "Beaconsfield", "Birch", "Birchanger_Green", "Blackburn_with_Darwen",
    "Bothwell", "Bridgwater", "Burton-in-Kendal", "Burtonwood", "Cardiff_Gate", "Cardiff_West", "Charnock_Richard",
    "Cherwell_Valley", "Chester", "Chieveley", "Clacket_Lane", "Cobham", "Corley", "Cullompton", "Donington_Park",
    "Durham", "Exeter", "Ferrybridge", "Fleet", "Frankley", "Gloucester", "Gordano", "Grantham_North",
    "Gretna_Green", "Hamilton", "Hartshead_Moor", "Heston", "Hilton_Park", "Hopwood_Park", "Keele",
    "Killington_Lake", "Kinross", "Knutsford", "Lancaster_(Forton)", "Leicester_Forest_East", "Leigh_Delamere",
    "London_Gateway", "Magor", "Maidstone", "Medway", "Membury", "Newport_Pagnell", "Northampton",
    "Norton_Canes", "Oxford", "Pease_Pottage", "Reading", "Rivington", "Rownhams", "Sandbach", "Sarn_Park",
    "Scotch_Corner", "Sedgemoor", "Severn_View", "Skelton_Lake", "South_Mimms", "Southwaite", "Stafford",
    "Stirling", "Strensham", "Swansea", "Tamworth", "Taunton_Deane", "Tebay", "Telford", "Thurrock",
    "Tibshelf", "Toddington", "Trowell", "Warwick", "Watford_Gap", "Wetherby", "Winchester", "Woodall",
    "Woolley_Edge"
]

base_url = "https://motorwayservices.uk/"

if __name__ == "__main__":
    mode = "lite"  # Change to "full" for full mode
    all_stations_data = {}
    for station in stations:
        url = base_url + station
        station_data = get_services_info(url, mode)
        if station_data:
            all_stations_data[station] = station_data
        print("Completed", station)

    with open(f"facilities_{mode}.json", "w") as f:
        json.dump(all_stations_data, f, indent=4)
    print(f"All restaurant and shop information saved to facilities_{mode}.json")