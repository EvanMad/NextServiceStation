package gis

import (
	"database/sql"
	"fmt"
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
	Name      string  `db:"name"`
	Latitude  float64 `db:"latitude"`
	Longitude float64 `db:"longitude"`
	Motorway  string  `db:"motorway"`
	distance  float64 // Not got from DB
}

func GetNearestMotorway(db *sql.DB, lat, lon float64) (Motorway, error) {
	query := `
		SELECT id, motorway, way_id
		FROM motorways
		ORDER BY geom <-> ST_SetSRID(ST_MakePoint($1, $2), 4326)
		LIMIT 1;
	`
	var motorway Motorway
	// Query the nearest motorway
	err := db.QueryRow(query, lon, lat).Scan(&motorway.ID, &motorway.Motorway, &motorway.WayID)
	if err != nil {
		return Motorway{}, err
	}

	//var allPoints [][]Point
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

		fmt.Println(WKT)

		//points, err := FromTextToPoint(WKT)
		//if err != nil {
		//	return nil, fmt.Errorf("error converting WKT to points: %w", err)
		//}
		//allPoints = append(allPoints, points)

	}

	return motorway, nil
}

func GetServiceStationsOnMotorway(db *sql.DB, motorway Motorway) ([]ServiceStation, error) {
	query := `
		SELECT name, latitude, longitude, motorway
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
		if err := rows.Scan(&station.Name, &station.Latitude, &station.Longitude, &station.Motorway); err != nil {
			return nil, err
		}
		stations = append(stations, station)
	}

	if err := rows.Err(); err != nil {
		return nil, err
	}

	return stations, nil
}

//func GetServiceStationDistances(db *sql.DB, stations []ServiceStation, loc Point) (float64, error) {
//	for _, station := range stations {
//
//	}
//}
