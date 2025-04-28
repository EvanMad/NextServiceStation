# ServiceStation


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**id** | **int** | Unique identifier for the service station | [optional] 
**name** | **str** | Name of the service station | [optional] 
**lat** | **float** | Latitude of the service station | [optional] 
**lon** | **float** | Longitude of the service station | [optional] 

## Example

```python
from openapi_client.models.service_station import ServiceStation

# TODO update the JSON string below
json = "{}"
# create an instance of ServiceStation from a JSON string
service_station_instance = ServiceStation.from_json(json)
# print the JSON string representation of the object
print(ServiceStation.to_json())

# convert the object into a dict
service_station_dict = service_station_instance.to_dict()
# create an instance of ServiceStation from a dict
service_station_from_dict = ServiceStation.from_dict(service_station_dict)
```
[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)


