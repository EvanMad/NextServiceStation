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

curl -X POST -H "Content-Type: application/json" -d '{
"loc0": {"lon": -1.551628, "lat": 53.616683},
"loc1": {"lon": -1.551672, "lat": 53.616568}
}' api.nextservicestation.co.uk/nss

[{"name" : "Donington Park", "motorway" : "M1", "geom" : "POINT(-1.3081 52.8218)", "distance" : 7885668.02837587}, {"name" : "Leicester Forest East", "motorway" : "M1", "geom" : "POINT(-1.206 52.6192)", "distance" : 7868431.01674225}, {"name" : "London Gateway", "motorway" : "M1", "geom" : "POINT(-0.264 51.631)", "distance" : 7757309.08035892}, {"name" : "Newport Pagnell", "motorway" : "M1", "geom" : "POINT(-0.7485 52.0831)", "distance" : 7811542.4600621}, {"name" : "Northampton", "motorway" : "M1", "geom" : "POINT(-0.9448 52.2092)", "distance" : 7830210.1212796}, {"name" : "Skelton Lake", "motorway" : "M1", "geom" : "POINT(-1.4719 53.7727)", "distance" : 7948062.28539137}, {"name" : "Tibshelf", "motorway" : "M1", "geom" : "POINT(-1.33179 53.13708)", "distance" : 7904580.96664957}, {"name" : "Toddington", "motorway" : "M1", "geom" : "POINT(-0.5021 51.9478)", "distance" : 7789340.24970936}, {"name" : "Trowell", "motorway" : "M1", "geom" : "POINT(-1.266 52.9632)", "distance" : 7891078.73778582}, {"name" : "Watford Gap", "motorway" : "M1", "geom" : "POINT(-1.1226 52.3069)", "distance" : 7846161.20615517}, {"name" : "Woodall", "motorway" : "M1", "geom" : "POINT(-1.2813 53.3152)", "distance" : 7911595.17893625}, {"name" : "Woolley Edge", "motorway" : "M1", "geom" : "POINT(-1.5494 53.6226)", "distance" : 7944135.32400042}]