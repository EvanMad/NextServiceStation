import csv
import json

from upload import normalize_location, places_at

PLACES = ["Costa Coffee", "northbound: KFC, SPAR", "and south-westbound: LEON"]


def test_gives_each_side_its_own_places():
    assert places_at("Birch Northbound", PLACES) == ["Costa Coffee", "KFC", "SPAR"]
    assert places_at("Birch Westbound", PLACES) == ["Costa Coffee", "LEON"]


def test_leaves_out_one_sided_places_when_there_is_no_side():
    assert places_at("Birch", PLACES) == ["Costa Coffee"]


def test_every_services_is_on_the_list_and_one_sided_places_have_a_home():
    with open("../service-stations/service_stations.csv") as f:
        names = [row["name"] for row in csv.DictReader(f)]
    with open("facilities.json") as f:
        facilities = json.load(f)
    for key, places in facilities.items():
        name = normalize_location(key)
        sides = [n for n in names if n == name or n.startswith(name + " ")]
        assert sides, f"{name} is not a service station"
        for listed in places.values():
            kept = {p for side in sides for p in places_at(side, listed)}
            for place in listed:
                assert set(place.split(": ")[-1].split(", ")) <= kept, (name, place)
