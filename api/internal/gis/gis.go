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

// GetNearestMotorwayWithStations finds the motorway closest to a point, and everything we know about
// its service stations. It returns ErrNoServiceStations if there aren't any on it.
func GetNearestMotorwayWithStations(db *sql.DB, lat, lon float64) (Motorway, error) {
	// Motorway points are stored as (lat, lon), and service stations as (lon, lat).
	// Some services are on two motorways, written like "M9/M80".
	// Prices are missing for some services, and are null when a garage doesn't sell that fuel.
	query := `
                WITH nearest_motorway AS (
                        SELECT id, motorway, way_id
                        FROM motorways
                        ORDER BY geom <-> ST_SetSRID(ST_MakePoint($1, $2), 4326)
                        LIMIT 1
                )
                SELECT
                        nm.id, nm.motorway, nm.way_id,
                        (
                                SELECT json_agg(json_build_object(
                                        'name', ss.name,
                                        'motorway', ss.motorway,
                                        'wkt', ST_AsText(ss.geom),
                                        'distance', ST_Distance(geography(ss.geom), geography(ST_SetSRID(ST_MakePoint($2, $1), 4326))) * 0.000621371, -- Convert meters to miles
                                        'price1', COALESCE(fp.price_1, 0),
                                        'price2', COALESCE(fp.price_2, 0),
                                        'facilities', (
                                                SELECT json_agg(json_build_object(
                                                        'facility_type', f.facility_type,
                                                        'facility_name', f.facility_name
                                                ))
                                                FROM facilities f
                                                WHERE f.location = ss.name
                                        )
                                ))
                                FROM service_stations ss
                                LEFT JOIN fuel_prices fp ON fp.service_station_name = ss.name
                                WHERE nm.motorway = ANY(string_to_array(ss.motorway, '/'))
                        ) as stations
                FROM nearest_motorway nm;
        `

	var motorway Motorway
	var stationsJSON []byte

	err := db.QueryRow(query, lat, lon).Scan(&motorway.ID, &motorway.Motorway, &motorway.WayID, &stationsJSON)
	if err != nil {
		return Motorway{}, fmt.Errorf("error finding nearest motorway: %w", err)
	}
	if stationsJSON == nil {
		return Motorway{}, ErrNoServiceStations
	}

	var stations []ServiceStation
	if err := json.Unmarshal(stationsJSON, &stations); err != nil {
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
