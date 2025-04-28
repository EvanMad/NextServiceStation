# openapi_client.DefaultApi

All URIs are relative to *http://localhost*

Method | HTTP request | Description
------------- | ------------- | -------------
[**get_health**](DefaultApi.md#get_health) | **GET** /health | Health Check
[**post_nss**](DefaultApi.md#post_nss) | **POST** /nss | Get nearest service stations towards the destination


# **get_health**
> GetHealth200Response get_health()

Health Check

### Example


```python
import openapi_client
from openapi_client.models.get_health200_response import GetHealth200Response
from openapi_client.rest import ApiException
from pprint import pprint

# Defining the host is optional and defaults to http://localhost
# See configuration.py for a list of all supported configuration parameters.
configuration = openapi_client.Configuration(
    host = "http://localhost"
)


# Enter a context with an instance of the API client
with openapi_client.ApiClient(configuration) as api_client:
    # Create an instance of the API class
    api_instance = openapi_client.DefaultApi(api_client)

    try:
        # Health Check
        api_response = api_instance.get_health()
        print("The response of DefaultApi->get_health:\n")
        pprint(api_response)
    except Exception as e:
        print("Exception when calling DefaultApi->get_health: %s\n" % e)
```



### Parameters

This endpoint does not need any parameter.

### Return type

[**GetHealth200Response**](GetHealth200Response.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: Not defined
 - **Accept**: application/json

### HTTP response details

| Status code | Description | Response headers |
|-------------|-------------|------------------|
**200** | Service is healthy |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

# **post_nss**
> PostNSS200Response post_nss(nss_request)

Get nearest service stations towards the destination

### Example


```python
import openapi_client
from openapi_client.models.nss_request import NSSRequest
from openapi_client.models.post_nss200_response import PostNSS200Response
from openapi_client.rest import ApiException
from pprint import pprint

# Defining the host is optional and defaults to http://localhost
# See configuration.py for a list of all supported configuration parameters.
configuration = openapi_client.Configuration(
    host = "http://localhost"
)


# Enter a context with an instance of the API client
with openapi_client.ApiClient(configuration) as api_client:
    # Create an instance of the API class
    api_instance = openapi_client.DefaultApi(api_client)
    nss_request = openapi_client.NSSRequest() # NSSRequest | 

    try:
        # Get nearest service stations towards the destination
        api_response = api_instance.post_nss(nss_request)
        print("The response of DefaultApi->post_nss:\n")
        pprint(api_response)
    except Exception as e:
        print("Exception when calling DefaultApi->post_nss: %s\n" % e)
```



### Parameters


Name | Type | Description  | Notes
------------- | ------------- | ------------- | -------------
 **nss_request** | [**NSSRequest**](NSSRequest.md)|  | 

### Return type

[**PostNSS200Response**](PostNSS200Response.md)

### Authorization

No authorization required

### HTTP request headers

 - **Content-Type**: application/json
 - **Accept**: application/json

### HTTP response details

| Status code | Description | Response headers |
|-------------|-------------|------------------|
**200** | Successfully retrieved service stations |  -  |
**400** | Bad Request (e.g., invalid JSON payload) |  -  |
**404** | Not Found (e.g., no service stations found near the route) |  -  |
**500** | Internal Server Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to Model list]](../README.md#documentation-for-models) [[Back to README]](../README.md)

