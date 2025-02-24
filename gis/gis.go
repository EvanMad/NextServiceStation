package gis

import (
	"database/sql"
	"encoding/json"
	"errors"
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
	Name       string  `db:"name"`
	Geom       Point   `db:"geom"`
	WKT        string  `db:"wkt"`
	Motorway   string  `db:"motorway"`
	Distance   float64 // Not got from DB
	Price1     float64
	Price2     float64
	Facilities []Facility `json:"facilities"`
}

type Facility struct {
	FacilityType string `json:"facility_type"`
	FacilityName string `json:"facility_name"`
}

var NoServiceStationsErr = errors.New("no stations found")

func GetNearestMotorwayWithStations(db *sql.DB, lat, lon float64) (Motorway, error) {
	// First, find the nearest motorway and check its distance
	distanceCheckQuery := `
        SELECT 
            id, 
            motorway, 
            way_id,
            ST_Distance(geography(geom), geography(ST_SetSRID(ST_MakePoint($1, $2), 4326))) AS distance_meters
        FROM motorways
        ORDER BY geom <-> ST_SetSRID(ST_MakePoint($1, $2), 4326)
        LIMIT 1;
    `

	var motorwayID int
	var motorwayName string
	var wayID int
	var distanceMeters float64

	err := db.QueryRow(distanceCheckQuery, lat, lon).Scan(&motorwayID, &motorwayName, &wayID, &distanceMeters)
	if err != nil {
		return Motorway{}, err
	}

	// Check if the motorway is too far away
	if distanceMeters > 500 {
		return Motorway{}, NoServiceStationsErr
	}

	// Continue with original query to get service stations
	query := `
        WITH service_stations AS (
            SELECT name, motorway, geom
            FROM service_stations
            WHERE motorway = $3
        )
        SELECT 
            $4 as id, $5 as motorway, $6 as way_id,
            json_agg(json_build_object(
                'name', ss.name,
                'motorway', ss.motorway,
                'wkt', ST_AsText(ss.geom),
                'distance', ST_Distance(geography(ss.geom), geography(ST_SetSRID(ST_MakePoint($1, $2), 4326))) * 0.000621371 -- Convert meters to miles
            )) as stations
        FROM service_stations ss
        GROUP BY ss.motorway;
    `

	var motorway Motorway
	var stationsJSON []byte

	err = db.QueryRow(query, lat, lon, motorwayName, motorwayID, motorwayName, wayID).Scan(
		&motorway.ID, &motorway.Motorway, &motorway.WayID, &stationsJSON)
	if err != nil {
		return Motorway{}, err
	}

	var stations []ServiceStation

	if stationsJSON != nil {
		err = json.Unmarshal(stationsJSON, &stations)
		if err != nil {
			return Motorway{}, fmt.Errorf("error unmarshalling service stations JSON: %w", err)
		}

		// Convert WKT strings to Point structs *after* unmarshalling using FromTextToPoint
		for i := range stations {
			point, err := FromTextToPoint(stations[i].WKT) // Use your FromTextToPoint
			if err != nil {
				return Motorway{}, fmt.Errorf("error converting WKT to point: %w", err)
			}
			stations[i].Geom = point // Assign the Point struct
		}
		// Add prices
		for i := range stations {
			query = `SELECT price_1, price_2 FROM fuel_prices WHERE service_station_name = $1;`
			err = db.QueryRow(query, stations[i].Name).Scan(&stations[i].Price1, &stations[i].Price2)
			if err != nil {
				return Motorway{}, err
			}
		}
		for i := range stations {
			query = `SELECT facility_type, facility_name FROM facilities WHERE location = $1;`
			rows, err := db.Query(query, stations[i].Name)
			defer rows.Close()
			if err != nil {
				return Motorway{}, err
			}

			for rows.Next() {
				var facility Facility
				err = rows.Scan(&facility.FacilityType, &facility.FacilityName)
				if err != nil {
					return Motorway{}, err
				}
				stations[i].Facilities = append(stations[i].Facilities, facility)
			}
		}
	} else {
		return Motorway{}, NoServiceStationsErr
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

		if dist1 <= dist0 {
			movingTowards = append(movingTowards, station)
		}
	}

	sort.Slice(movingTowards, func(i, j int) bool {
		dist1_i := calculateDistance(loc1, movingTowards[i].Geom)
		dist1_j := calculateDistance(loc1, movingTowards[j].Geom)
		return dist1_i < dist1_j
	})

	if len(movingTowards) == 0 {
		return movingTowards
	}

	movingTowards = movingTowards[:limit]

	return movingTowards
}
