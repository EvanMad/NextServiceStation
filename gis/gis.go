package gis

import (
	"database/sql"
	"fmt"
	"sort"
)

type Point struct {
	Lat float64
	Lon float64
}

type Motorway struct {
	ID       int32   `db:"id"`
	Motorway string  `db:"motorway"`
	WayID    int64   `db:"way_id"`
	Geom     []Point `db:"geom"`
}

type ServiceStation struct {
	Name     string  `db:"name"`
	Geom     Point   `db:"geom"`
	Motorway string  `db:"motorway"`
	Distance float64 // Not got from DB
}

// These functions are incredibly scuffed, i do 2 queries because you can't scan out the geom data natively
// Still a bad solution. Needs to be squashed into one DB query
func GetNearestMotorway(db *sql.DB, lat, lon float64) (Motorway, error) {
	query := `
		SELECT id, motorway, way_id
		FROM motorways
		ORDER BY geom <-> ST_SetSRID(ST_MakePoint($1, $2), 4326)
		LIMIT 1;
	`
	var motorway Motorway
	// Query the nearest motorway
	err := db.QueryRow(query, lat, lon).Scan(&motorway.ID, &motorway.Motorway, &motorway.WayID)
	if err != nil {
		return Motorway{}, err
	}

	var points []Point
	query2 := `
		SELECT ST_AsText(geom)
		FROM motorways
		WHERE  motorway = $1;
		`

	rows, err := db.Query(query2, motorway.Motorway)
	if err != nil {
		return Motorway{}, err
	}

	defer rows.Close()
	for rows.Next() {
		var WKT string
		if err := rows.Scan(&WKT); err != nil {
			return Motorway{}, err
		}

		point, err := FromTextToPoint(WKT)
		if err != nil {
			return Motorway{}, fmt.Errorf("error converting WKT to points: %w", err)
		}
		points = append(points, point)
	}

	motorway.Geom = points

	return motorway, nil
}

func GetServiceStationsOnMotorway(db *sql.DB, motorway Motorway) ([]ServiceStation, error) {
	query := `
		SELECT name, motorway
		FROM service_stations
		WHERE motorway = $1
	`

	var stations []ServiceStation
	rows, err := db.Query(query, motorway.Motorway)
	if err != nil {
		return stations, err
	}

	defer rows.Close()

	for rows.Next() {
		var station ServiceStation
		if err := rows.Scan(&station.Name, &station.Motorway); err != nil {
			return nil, err
		}

		// Then do geo data
		query2 := `
			SELECT ST_AsText(geom)
			FROM service_stations
			WHERE name = $1
		`
		var WKT string
		err = db.QueryRow(query2, station.Name).Scan(&WKT)
		point, _ := FromTextToPoint(WKT)
		station.Geom = point

		stations = append(stations, station)
	}

	if err := rows.Err(); err != nil {
		return nil, err
	}

	return stations, nil
}

func GetServiceStationDistances(db *sql.DB, stations []ServiceStation, loc Point) error {
	for i := range stations {
		query := `
            SELECT 
                ST_Distance(
                    geography(geom),
                    geography(ST_SetSRID(ST_MakePoint($2, $3), 4326))
                ) as distance
            FROM service_stations 
            WHERE name = $1
        `
		var distance float64
		err := db.QueryRow(query, stations[i].Name, loc.Lon, loc.Lat).Scan(&distance)
		if err != nil {
			return fmt.Errorf("error calculating distance for station %s: %w", stations[i].Name, err)
		}
		stations[i].Distance = distance // Modify the original element
	}
	return nil
}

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
