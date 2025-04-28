# PostNSS200Response


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**stations** | [**List[ServiceStation]**](ServiceStation.md) |  | [optional] 

## Example

```python
from openapi_client.models.post_nss200_response import PostNSS200Response

# TODO update the JSON string below
json = "{}"
# create an instance of PostNSS200Response from a JSON string
post_nss200_response_instance = PostNSS200Response.from_json(json)
# print the JSON string representation of the object
print(PostNSS200Response.to_json())

# convert the object into a dict
post_nss200_response_dict = post_nss200_response_instance.to_dict()
# create an instance of PostNSS200Response from a dict
post_nss200_response_from_dict = PostNSS200Response.from_dict(post_nss200_response_dict)
```
[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)


