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

class Outcomes(Enum):
    SUCCESS = 1
    FAIL = 2

class Point(BaseModel):
    lat: float
    lon: float
    
class SimpleTestCase(BaseModel):
    loc0 : Point
    loc1 : Point
    # expected_stations : Optional[list[ServiceStation]]
    expected_stations_number : int

def run_simple_case(api : DefaultApi, case : SimpleTestCase):
    req = NSSRequest(
        loc0=case.loc0.model_dump(),
        loc1=case.loc1.model_dump(),
        demoMode=False
    )
    response = api.post_nss(nss_request=req)
    assert(len(response.stations) == case.expected_stations_number)
    pass

def main():
        
    configuration = Configuration(
    host="https://api.nextservicestation.co.uk"
    )
    api_client = ApiClient(configuration)
    api = DefaultApi(api_client)
    
    case0 = SimpleTestCase(
        loc0=Point(lat=53.616683, lon=-1.551628),
        loc1=Point(lat=53.616568, lon=-1.551672),
        expected_stations_number=5
    )
    run_simple_case(api, case0)
    
if __name__ == "__main__":
    main()
