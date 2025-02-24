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

type MotorwayInfo struct {
	Name       string   `json:"name"`
	Directions []string `json:"directions"`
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
	}

	motorway.ServiceStations = stations

	return motorway, nil
}

// GetMotorwayByName retrieves a specific motorway and its service stations by name
func GetMotorwayByName(db *sql.DB, motorwayName string) (Motorway, error) {
	query := `
                WITH target_motorway AS (
                        SELECT id, motorway, way_id, geom
                        FROM motorways
                        WHERE motorway = $1
                        LIMIT 1
                ),
                service_stations AS (
                        SELECT name, motorway, geom
                        FROM service_stations
                        WHERE motorway = $1
                )
                SELECT 
                        tm.id, tm.motorway, tm.way_id,
                        json_agg(json_build_object(
                                'name', ss.name,
                                'motorway', ss.motorway,
                                'wkt', ST_AsText(ss.geom)
                        )) as stations
                FROM target_motorway tm
                LEFT JOIN service_stations ss ON tm.motorway = ss.motorway
                GROUP BY tm.id, tm.motorway, tm.way_id, tm.geom;
        `

	var motorway Motorway
	var stationsJSON []byte

	err := db.QueryRow(query, motorwayName).Scan(&motorway.ID, &motorway.Motorway, &motorway.WayID, &stationsJSON)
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
			point, err := FromTextToPoint(stations[i].WKT)
			if err != nil {
				return Motorway{}, fmt.Errorf("error converting WKT to point: %w", err)
			}
			stations[i].Geom = point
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
	}

	motorway.ServiceStations = stations

	return motorway, nil
}

// GetAllMotorways retrieves all motorways in the system
func GetAllMotorways(db *sql.DB) ([]MotorwayInfo, error) {
	query := `
        SELECT DISTINCT motorway FROM motorways ORDER BY motorway;
    `

	rows, err := db.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var motorways []MotorwayInfo
	for rows.Next() {
		var name string
		if err := rows.Scan(&name); err != nil {
			return nil, err
		}
		
		// For each motorway, add standard directions (UK motorways typically have Northbound/Southbound or Eastbound/Westbound)
		directions := []string{"Northbound", "Southbound", "Eastbound", "Westbound"}
		
		motorways = append(motorways, MotorwayInfo{
			Name:       name,
			Directions: directions,
		})
	}

	return motorways, nil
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

	if len(movingTowards) > limit {
		movingTowards = movingTowards[:limit]
	}

	return movingTowards
}

// GetStationsByDirection returns service stations filtered by cardinal direction
func GetStationsByDirection(stations []ServiceStation, direction string, limit int) ([]ServiceStation, error) {
	if len(stations) == 0 {
		return []ServiceStation{}, nil
	}

	// For UK motorways, we'll sort stations by latitude/longitude based on the direction
	// This is a simplified approximation - in a real system you would have more precise data
	sort.Slice(stations, func(i, j int) bool {
		switch direction {
		case "Northbound":
			return stations[i].Geom.Lat > stations[j].Geom.Lat // Higher latitude = further north
		case "Southbound":
			return stations[i].Geom.Lat < stations[j].Geom.Lat // Lower latitude = further south
		case "Eastbound":
			return stations[i].Geom.Lon > stations[j].Geom.Lon // Higher longitude = further east
		case "Westbound":
			return stations[i].Geom.Lon < stations[j].Geom.Lon // Lower longitude = further west
		default:
			return false
		}
	})

	if direction != "Northbound" && direction != "Southbound" && 
	   direction != "Eastbound" && direction != "Westbound" {
		return nil, errors.New("invalid direction specified")
	}

	// Take up to 'limit' stations
	if len(stations) > limit {
		stations = stations[:limit]
	}

	return stations, nil
}
