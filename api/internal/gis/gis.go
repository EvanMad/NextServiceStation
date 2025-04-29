package gis

import (
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"sort"
	"log"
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

var ErrNoServiceStations = errors.New("no service stations")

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

func GetNearestMotorwayWithStations(db *sql.DB, lat, lon float64) (Motorway, error) {
	query := `
                WITH nearest_motorway AS (
                        SELECT id, motorway, way_id, geom
                        FROM motorways
                        ORDER BY geom <-> ST_SetSRID(ST_MakePoint($1, $2), 4326)
                        LIMIT 1
                ),
                service_stations AS (
                        SELECT name, motorway, geom
                        FROM service_stations
                        WHERE motorway = (SELECT motorway FROM nearest_motorway)
                )
                SELECT
                        nm.id, nm.motorway, nm.way_id,
                        json_agg(json_build_object(
                                'name', ss.name,
                                'motorway', ss.motorway,
                                'wkt', ST_AsText(ss.geom),
                                'distance', ST_Distance(geography(ss.geom), geography(ST_SetSRID(ST_MakePoint($2, $1), 4326))) * 0.000621371 -- Convert meters to miles
                        )) as stations
                FROM nearest_motorway nm
                LEFT JOIN service_stations ss ON nm.motorway = ss.motorway
                GROUP BY nm.id, nm.motorway, nm.way_id, nm.geom;
        `

	var motorway Motorway
	var stationsJSON []byte

	err := db.QueryRow(query, lat, lon).Scan(&motorway.ID, &motorway.Motorway, &motorway.WayID, &stationsJSON)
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
			defer func() {
				if err := rows.Close(); err != nil {
					log.Printf("Error closing DB: %v", err)
				}
			}()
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

	if len(movingTowards) <= 0 {
		return movingTowards
	}

	sort.Slice(movingTowards, func(i, j int) bool {
		dist1_i := calculateDistance(loc1, movingTowards[i].Geom)
		dist1_j := calculateDistance(loc1, movingTowards[j].Geom)
		return dist1_i < dist1_j
	})

	if len(movingTowards) <= limit {
		return movingTowards
	}

	movingTowards = movingTowards[:limit]

	return movingTowards
}
