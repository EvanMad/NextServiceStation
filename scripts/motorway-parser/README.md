SELECT motorway
FROM motorways
ORDER BY geom <-> ST_SetSRID(ST_MakePoint(-1.743133, 52.395272), 4326)
LIMIT 1;

52.395272, -1.743133

53.616683, -1.551628
53.616568, -1.551672
curl "http://localhost:8080/nearest-motorway?lat=53.616683&lon=-1.551628"

curl -X POST -H "Content-Type: application/json" -d '{
"loc0": {"lon": -1.551628, "lat": 53.616683},
"loc1": {"lon": -1.551672, "lat": 53.616568}
}' http://localhost:8080/nss