package gis

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"sort"
)

type Point struct {
	Lat float64
	Lon float64
}

type Motorway struct {
	ID              int32            `db:"id"`
	Motorway        string           `db:"motorway"`
	WayID           int64            `db:"way_id"`
	Geom            []Point          `db:"geom"`
	ServiceStations []ServiceStation `db:"service_stations"`
}

type ServiceStation struct {
	Name     string  `db:"name"`
	Geom     Point   `db:"geom"`
	WKT      string  `db:"wkt"`
	Motorway string  `db:"motorway"`
	Distance float64 // Not got from DB
}

func GetNearestMotorwayWithStations(db *sql.DB, lat0, lon0, lat1, lon1 float64, limit int) (Motorway, error) {
	query := `
                WITH nearest_motorway AS (
                        SELECT id, motorway, way_id, geom
                        FROM motorways
                        ORDER BY geom <-> ST_SetSRID(ST_MakePoint($1, $2), 4326)  -- $2 for lon0, $1 for lat0
                        LIMIT 1
                ),
                service_stations AS (
                        SELECT name, motorway, geom
                        FROM service_stations
                        WHERE motorway = (SELECT motorway FROM nearest_motorway)
                ),
                ranked_stations AS (
                        SELECT 
                                name, 
                                motorway, 
                                geom,
                                ST_Distance(geography(geom), geography(ST_SetSRID(ST_MakePoint($2, $1), 4326))) as dist0,  -- Distance from loc0
                                ST_Distance(geography(geom), geography(ST_SetSRID(ST_MakePoint($4, $3), 4326))) as dist1   -- Distance from loc1
                        FROM service_stations
                ),
                filtered_stations AS (
                        SELECT name, motorway, geom, dist1
                        FROM ranked_stations
                        WHERE dist1 < dist0  -- Filter for stations closer to loc1
                        ORDER BY dist1         -- Order by distance to loc1
                        LIMIT $5                -- Limit the number of stations
                )
                SELECT 
                        nm.id, nm.motorway, nm.way_id,
                        json_agg(json_build_object(
                                'name', fs.name,
                                'motorway', fs.motorway,
                                'wkt', ST_AsText(fs.geom),
                                'distance', fs.dist1 -- Use the pre-calculated dist1
                        )) as stations
                FROM nearest_motorway nm
                LEFT JOIN filtered_stations fs ON nm.motorway = fs.motorway
                GROUP BY nm.id, nm.motorway, nm.way_id, nm.geom;
        `

	var motorway Motorway
	var stationsJSON []byte

	err := db.QueryRow(query, lat0, lon0, lat1, lon1, limit).Scan(&motorway.ID, &motorway.Motorway, &motorway.WayID, &stationsJSON)
	if err != nil {
		return Motorway{}, err
	}

	var stations []ServiceStation
	if stationsJSON != nil {
		err = json.Unmarshal(stationsJSON, &stations)
		if err != nil {
			return Motorway{}, fmt.Errorf("error unmarshalling service stations JSON: %w", err)
		}

		for i := range stations {
			point, err := FromTextToPoint(stations[i].WKT)
			if err != nil {
				return Motorway{}, fmt.Errorf("error converting WKT to point: %w", err)
			}
			stations[i].Geom = point
		}
	}

	motorway.ServiceStations = stations

	return motorway, nil
}

// GetDirection Iterates over an array of service stations and adds the distance from the user
// In future, this can be sped up by using POSTGIS functions for this.
func GetDirection(stations []ServiceStation, loc0 Point, loc1 Point, limit int) []ServiceStation {
	movingTowards := []ServiceStation{}

	for _, station := range stations {
		dist0 := calculateDistance(loc0, station.Geom) // Distance from loc0 to station
		dist1 := calculateDistance(loc1, station.Geom) // Distance from loc1 to station

		if dist1 < dist0 {
			movingTowards = append(movingTowards, station)
		}
	}

	sort.Slice(movingTowards, func(i, j int) bool {
		dist1_i := calculateDistance(loc1, movingTowards[i].Geom)
		dist1_j := calculateDistance(loc1, movingTowards[j].Geom)
		return dist1_i < dist1_j
	})

	movingTowards = movingTowards[:limit]

	return movingTowards
}
