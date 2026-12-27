import csv

import fuel
from fuel import Pump, find_pump, parse_pumps

HEADER = "forecourts.node_id,forecourts.brand_name,forecourts.temporary_closure,forecourts.permanent_closure,forecourts.fuel_price.E10,forecourts.fuel_price.B7S\n"


def test_reads_prices():
    pumps = parse_pumps(HEADER + "a,BP ,false,false,169.9000,199.9000\n")
    assert pumps == {"a": Pump("a", "BP", 169.9, 199.9)}


def test_ignores_missing_and_impossible_prices():
    pumps = parse_pumps(HEADER + "a,BP,false,false,,1.999\n")
    assert pumps["a"].price_1 is None
    assert pumps["a"].price_2 is None


def test_skips_closed_garages():
    rows = "a,BP,TRUE,false,169.9,199.9\nb,BP,false,true,169.9,199.9\n"
    assert parse_pumps(HEADER + rows) == {}


FORECOURTS = {"Abington": "a", "Frankley Northbound": "n", "Frankley Southbound": "s"}
PUMPS = {
    "a": Pump("a", "Welcome Break", 170.9, 199.9),
    "n": Pump("n", "BP", 155.9, 183.9),
    "s": Pump("s", "BP", 153.9, 183.9),
}


def test_finds_the_garage_on_each_side():
    assert find_pump("Abington", FORECOURTS, PUMPS).site_id == "a"
    assert find_pump("Frankley Southbound", FORECOURTS, PUMPS).price_1 == 153.9


def test_uses_the_dearer_side_when_it_could_be_either():
    assert find_pump("Frankley", FORECOURTS, PUMPS).price_1 == 155.9


def test_never_guesses():
    assert find_pump("Nowhere", FORECOURTS, PUMPS) is None
    assert find_pump("Abington", FORECOURTS, {}) is None
    unpriced = {"a": Pump("a", "BP", None, None)}
    assert find_pump("Abington", FORECOURTS, unpriced) is None


def test_every_garage_is_listed_once():
    with open(fuel.FORECOURTS_CSV) as f:
        rows = list(csv.DictReader(f))
    for column in ("service_station", "site_id"):
        values = [row[column] for row in rows]
        assert len(values) == len(set(values))


def test_every_service_station_has_a_garage():
    forecourts = fuel.load_forecourts()
    pumps = {site_id: Pump(site_id, "", 1, 1) for site_id in forecourts.values()}
    with open("../service-stations/service_stations.csv") as f:
        names = [row["name"] for row in csv.DictReader(f)]
    assert [n for n in names if not find_pump(n, forecourts, pumps)] == []
