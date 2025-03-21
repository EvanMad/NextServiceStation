import requests
import json

BASE_URL_PROD = "https://api.nextservicestation.co.uk"
BASE_URL_LOCAL = "http://localhost:8080"

BASE_URL = BASE_URL_LOCAL

def test_health():
    HEALTH_URL = f"{BASE_URL}/health"
    r = requests.get(HEALTH_URL)
    assert r.status_code == 200
    assert r.json() == {"STATUS": "UP"}


def test_stations_demo():
    STATIONS_URL = f"{BASE_URL}/nss"
    payload = {
        "loc0": {"lon": 0, "lat": 0},
        "loc1": {"lon": 0, "lat": 0},
        "demoMode": True,
    }

    r = requests.post(STATIONS_URL, data=json.dumps(payload))
    assert r.status_code == 200
    assert len(r.json()) > 0


def test_stations_0_0():
    STATIONS_URL = f"{BASE_URL}/nss"
    payload = {
        "loc0": {"lon": 0, "lat": 0},
        "loc1": {"lon": 0, "lat": 0},
        "demoMode": False,
    }

    r = requests.post(STATIONS_URL, data=json.dumps(payload))
    assert r.status_code != 200
    assert r.json() == {
        "error": "error converting WKT to point: invalid coordinate format"
    }


def test_stations_m1():
    STATIONS_URL = f"{BASE_URL}/nss"
    payload = {
        "loc0": {"lon": -1.551628, "lat": 53.616683},
        "loc1": {"lon": -1.551672, "lat": 53.616568},
        "demoMode": False,
    }

    r = requests.post(STATIONS_URL, data=json.dumps(payload))
    response = r.json()

    stations = response['stations']
    station_0_motorway = stations[0]['Motorway']
    station_0_facilities = stations[0]['facilities']

    assert r.status_code == 200
    assert len(station_0_facilities) == 18
    assert len(stations) == 5
    assert(station_0_motorway == 'M1')


def test_stations_m42():
    STATIONS_URL = f"{BASE_URL}/nss"
    payload = {
        "loc0": {"lon": -1.707178, "lat": 52.558711},
        "loc1": {"lon": -1.707077, "lat": 52.558787},
        "demoMode": False,
    }

    r = requests.post(STATIONS_URL, data=json.dumps(payload))
    print(r)
    response = r.json()

    stations = response['stations']
    station_0_motorway = stations[0]['Motorway']
    station_0_facilities = stations[0]['facilities']

    assert r.status_code == 200
    assert len(station_0_facilities) == 12
    assert len(stations) == 1
    assert(station_0_motorway == 'M42')

def test_stations_m40():
    # 52.228361, -1.523873
    # 52.228212, -1.523498
    STATIONS_URL = f"{BASE_URL}/nss"
    payload = {
        "loc0": {"lon": -1.523873, "lat": 52.228361},
        "loc1": {"lon": -1.523498, "lat": 52.228212},
        "demoMode": False,
    }

    r = requests.post(STATIONS_URL, data=json.dumps(payload))
    print(r.json())
    response = r.json()

    stations = response['stations']
    station_0_motorway = stations[0]['Motorway']
    station_0_facilities = stations[0]['facilities']

    assert r.status_code == 200
    assert station_0_facilities != None
    assert len(stations) == 1
    assert(station_0_motorway == 'M40')


if __name__ == "__main__":
    test_stations_m40()
