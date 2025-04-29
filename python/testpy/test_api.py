from openapi_client.configuration import Configuration
from openapi_client.api_client import ApiClient
from openapi_client.models.nss_request import NSSRequest
from openapi_client.models.point import Point
from openapi_client.api_client import ApiClient
from openapi_client.api.default_api import DefaultApi
from openapi_client.models.service_station import ServiceStation
from pydantic import BaseModel
from enum import Enum
from typing import Optional

HOST_URL_LOCAL = "http://localhost:8080"
HOST_URL_PROD = "https://api.nextservicestation.co.uk"

class Outcomes(Enum):
    SUCCESS = 1
    FAIL = 2

class Point(BaseModel):
    lat: float
    lon: float

class SimpleTestCase(BaseModel):
    loc0 : Point
    loc1 : Point
    expected_stations : Optional[list[ServiceStation]] = None
    expected_stations_number : int

# This function compares two ServiceStation objects, ignoring None values
# It's a bit hacky, but it allows me to pass partial service station objects into the test cases
# and compare them to the full service station objects returned by the API
def compare_partial_service_stations(ss1: ServiceStation, ss2: ServiceStation) -> bool:
    for field_name in ServiceStation.model_fields:
        value1 = getattr(ss1, field_name)
        value2 = getattr(ss2, field_name)
        if value1 is not None and value2 is not None and value1 != value2:
            return False
        elif (value1 is not None and value2 is None) or (value1 is None and value2 is not None):
            pass
    return True

def run_simple_case(api : DefaultApi, case : SimpleTestCase):
    req = NSSRequest(
        loc0=case.loc0.model_dump(),
        loc1=case.loc1.model_dump(),
        demoMode=False
    )
    response = api.post_nss(nss_request=req)
    
    assert len(response.stations) == case.expected_stations_number
    
    # if case.expected_stations:
    #     for i, station in enumerate(response.stations):
    #         assert station.name == case.expected_stations[i].name
    
    if case.expected_stations:
        for i, station in enumerate(response.stations):
            assert compare_partial_service_stations(station, case.expected_stations[i])

def get_api_client() -> DefaultApi:
    configuration = Configuration(
        host=HOST_URL_LOCAL
    )
    api_client = ApiClient(configuration)
    return DefaultApi(api_client)

def test_health():
    api = get_api_client()
    response = api.get_health()
    assert response.status == "UP"

def test_simple_case_0():
    api = get_api_client()
    case = SimpleTestCase(
        loc0=Point(lat=53.616683, lon=-1.551628),
        loc1=Point(lat=53.616568, lon=-1.551672),
        expected_stations_number=5
    )
    run_simple_case(api, case)

# M6 heading west, should contain all 5 stations on M6
def test_M6_west():
    # 52.405698, -1.202540
    # 52.405738, -1.203239
    api = get_api_client()
    case = SimpleTestCase(
        loc0=Point(lat=52.405698, lon=-1.202540),
        loc1=Point(lat=52.405738, lon=-1.203239),
        expected_stations_number=5
    )
    run_simple_case(api, case)
    
def test_M6_east():
    # 52.503266, -1.741609
    # 52.501986, -1.741084
    api = get_api_client()
    case = SimpleTestCase(
        loc0=Point(lat=52.503266, lon=-1.741609),
        loc1=Point(lat=52.501986, lon=-1.741084),
        expected_stations_number=1
    )
    run_simple_case(api, case)

def test_M5_north():
    # 52.015876, -2.120503
    # 52.016480, -2.120215
    api = get_api_client()
    case = SimpleTestCase(
        loc0=Point(lat=52.015876, lon=-2.120503),
        loc1=Point(lat=52.016480, lon=-2.120215),
        expected_stations_number=2
    )
    run_simple_case(api, case)

def test_M5_south():
    # 51.933115, -2.135214
    # 51.932650, -2.135542
    api = get_api_client()
    case = SimpleTestCase(
        loc0=Point(lat=51.933115, lon=-2.135214),
        loc1=Point(lat=51.932650, lon=-2.135542),
        expected_stations_number=5
    )
    run_simple_case(api, case)

def test_M40_north():
    # 51.886520, -1.204916
    # 51.887076, -1.205029
    api = get_api_client()
    case = SimpleTestCase(
        loc0=Point(lat=51.886520, lon=-1.204916),
        loc1=Point(lat=51.887076, lon=-1.205029),
        expected_stations_number=2,
        expected_stations=[
            ServiceStation(
                name="Cherwell Valley",
            ),
            ServiceStation(
                name="Warwick",
            ),
        ]
    )
    run_simple_case(api, case)  

if __name__ == "__main__":
    # test_simple_case_0()
    test_M40_north()