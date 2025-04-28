# NSSRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**loc0** | [**Point**](Point.md) |  | 
**loc1** | [**Point**](Point.md) |  | 
**demo_mode** | **bool** | Enable demo mode to use predefined coordinates | [optional] [default to False]

## Example

```python
from openapi_client.models.nss_request import NSSRequest

# TODO update the JSON string below
json = "{}"
# create an instance of NSSRequest from a JSON string
nss_request_instance = NSSRequest.from_json(json)
# print the JSON string representation of the object
print(NSSRequest.to_json())

# convert the object into a dict
nss_request_dict = nss_request_instance.to_dict()
# create an instance of NSSRequest from a dict
nss_request_from_dict = NSSRequest.from_dict(nss_request_dict)
```
[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)


