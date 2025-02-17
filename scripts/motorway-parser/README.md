SELECT motorway
FROM motorways
ORDER BY geom <-> ST_SetSRID(ST_MakePoint(-1.743133, 52.395272), 4326)
LIMIT 1;

52.395272, -1.743133

53.616683, -1.551628
curl "http://localhost:8080/nearest-motorway?lat=53.616683&lon=-1.551628"