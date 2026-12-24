from datetime import datetime

import pytest
import requests

import fuel
from fuel import Point, Pump, find_pump, is_stale, parse_pumps

NOW = datetime(2026, 12, 24)


def pump(site_id: str, lat: float, lon: float) -> Pump:
    return Pump(
        site_id=site_id, price_1=150, price_2=160, location=Point(lat=lat, lon=lon)
    )


def station(**changes) -> dict:
    return {
        "site_id": "a",
        "brand": "Moto",
        "prices": {"E10": 150.9, "B7": 160.9},
        "location": {"latitude": 53.0, "longitude": -1.0},
        **changes,
    }


def test_finds_the_pump_at_the_services():
    pumps = [pump("near", 53.003, -1.0), pump("at", 53.001, -1.0)]
    found, km = find_pump(pumps, Point(lat=53.0, lon=-1.0))
    assert found.site_id == "at"
    assert km == pytest.approx(0.11, abs=0.01)


def test_ignores_a_garage_in_the_next_town():
    assert find_pump([pump("town", 53.02, -1.0)], Point(lat=53.0, lon=-1.0)) == (
        None,
        None,
    )


def test_ignores_pumps_with_bad_coordinates():
    pumps = [pump("zero", 0, 0), pump("swapped", 530, -1)]
    assert find_pump(pumps, Point(lat=53.0, lon=-1.0)) == (None, None)


def test_skips_only_the_stations_it_cannot_read():
    bad = [
        station(prices=None),
        station(location={"latitude": None, "longitude": -1.0}),
        {"site_id": "empty"},
        None,
    ]
    pumps = parse_pumps({"stations": [*bad, station(prices={"B7": "160.9"})]})
    assert [(p.price_1, p.price_2) for p in pumps] == [(None, 160.9)]


@pytest.mark.parametrize(
    "last_updated, stale",
    [
        ("23/12/2026 11:30:13", False),
        ("06/11/2026 09:58:07", False),
        ("26/02/2025 11:45:37", True),
        ("yesterday", False),
        (None, False),
    ],
)
def test_is_stale(last_updated, stale):
    assert is_stale(last_updated, NOW) is stale


def test_one_broken_feed_does_not_lose_the_others(monkeypatch):
    class Response:
        def __init__(self, data):
            self.data = data

        def raise_for_status(self):
            pass

        def json(self):
            return self.data

    def get(url, headers, timeout):
        if url == "down":
            raise requests.ConnectionError("down")
        return Response(
            {"good": {"stations": [station()]}, "changed": {"sites": []}, "list": []}[
                url
            ]
        )

    monkeypatch.setattr(
        fuel, "retailers", {u: u for u in ("down", "changed", "list", "good")}
    )
    monkeypatch.setattr(requests, "get", get)
    assert [p.site_id for p in fuel.scrape()] == ["a"]
