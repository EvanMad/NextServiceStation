package gis

import (
	"cmp"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"slices"
	"strings"
)

type Point struct {
	Lat float64
	Lon float64
}

var ErrNoServiceStations = errors.New("no service stations")

type ServiceStation struct {
	Name       string  `db:"name"`
	Geom       Point   `db:"geom"`
	WKT        string  `db:"wkt"`
	Motorway   string  `db:"motorway"`
	Distance   float64 // Miles along the road. Not got from DB
	Price1     float64
	Price2     float64
	Facilities []Facility `json:"facilities"`
	// How you can walk to the services on the other side of the road: footbridge, subway or nothing
	Crossing string `json:"crossing,omitempty"`
}

type Facility struct {
	FacilityType string `json:"facility_type"`
	FacilityName string `json:"facility_name"`
}

// NextStations finds the next service stations for someone who has just driven from loc0 to loc1. It
// returns ErrNoServiceStations if there aren't any on their motorway.
func NextStations(db *sql.DB, loc0, loc1 Point, limit int) ([]ServiceStation, error) {
	roads, err := getRoadsNear(db, loc1)
	if err != nil {
		return nil, fmt.Errorf("error finding nearest motorways: %w", err)
	}
	here := whereWeAre(roads, loc0, loc1)
	if here < 0 {
		return nil, ErrNoServiceStations
	}
	motorway := roads[here].motorway
	stations, err := getServiceStations(db, motorway)
	if err != nil {
		return nil, err
	}
	road := slices.DeleteFunc(roads, func(s segment) bool { return s.motorway != motorway })
	return StationsAhead(road, stations, loc0, loc1, limit), nil
}

// getRoadsNear gets all of every motorway that's near a point. There's more than one at a junction.
func getRoadsNear(db *sql.DB, point Point) ([]segment, error) {
	// Motorway points are stored as (lat, lon), in the order you drive past them
	rows, err := db.Query(`
		SELECT motorway, way_id, ST_X(geom), ST_Y(geom)
		FROM motorways
		WHERE motorway IN (
			SELECT motorway FROM motorways
			ORDER BY geom <-> ST_SetSRID(ST_MakePoint($1, $2), 4326)
			LIMIT 100
		)
		ORDER BY way_id, id
	`, point.Lat, point.Lon)
	if err != nil {
		return nil, err
	}
	defer func() { _ = rows.Close() }()

	roads := []segment{}
	var lastWay int64
	var last Point
	for rows.Next() {
		var motorway string
		var way int64
		var next Point
		if err := rows.Scan(&motorway, &way, &next.Lat, &next.Lon); err != nil {
			return nil, err
		}
		if way == lastWay && next != last {
			roads = append(roads, segment{motorway: motorway, from: last, to: next})
		}
		lastWay, last = way, next
	}
	return roads, rows.Err()
}

// getServiceStations finds everything we know about the service stations on a motorway. It returns
// ErrNoServiceStations if there aren't any on it.
func getServiceStations(db *sql.DB, motorway string) ([]ServiceStation, error) {
	// Service stations are stored as (lon, lat).
	// Some services are on two motorways, written like "M9/M80".
	// Prices are missing for some services, and are null when a garage doesn't sell that fuel.
	// Crossing is read through to_jsonb so this still works until the pipelines have added it.
	query := `
                SELECT json_agg(json_build_object(
                        'name', ss.name,
                        'motorway', ss.motorway,
                        'crossing', to_jsonb(ss)->>'crossing',
                        'wkt', ST_AsText(ss.geom),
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
                WHERE $1 = ANY(string_to_array(ss.motorway, '/'));
        `

	var stationsJSON []byte
	if err := db.QueryRow(query, motorway).Scan(&stationsJSON); err != nil {
		return nil, fmt.Errorf("error finding service stations: %w", err)
	}
	if stationsJSON == nil {
		return nil, ErrNoServiceStations
	}

	var stations []ServiceStation
	if err := json.Unmarshal(stationsJSON, &stations); err != nil {
		return nil, fmt.Errorf("error unmarshalling service stations JSON: %w", err)
	}

	// Convert WKT strings to Point structs *after* unmarshalling using FromTextToPoint
	for i := range stations {
		point, err := FromTextToPoint(stations[i].WKT)
		if err != nil {
			return nil, fmt.Errorf("error converting WKT to point: %w", err)
		}
		stations[i].Geom = point
	}

	return stations, nil
}

// splitSide splits a name like "Birch Eastbound" into the services and the side of the road it's on.
// The side is empty if you can use the services from both directions.
func splitSide(name string) (services, side string) {
	for _, side := range []string{"Northbound", "Southbound", "Eastbound", "Westbound"} {
		if services, ok := strings.CutSuffix(name, " "+side); ok {
			return services, side
		}
	}
	return name, ""
}

// reachableFacilities lists what's at a service station, including the other side of the road if you
// can walk there
func reachableFacilities(station ServiceStation, stations []ServiceStation) []Facility {
	if station.Crossing == "" {
		return station.Facilities
	}
	services, _ := splitSide(station.Name)
	facilities := []Facility{}
	for _, other := range stations {
		if name, _ := splitSide(other.Name); name == services {
			facilities = append(facilities, other.Facilities...)
		}
	}
	slices.SortFunc(facilities, func(a, b Facility) int {
		return cmp.Or(
			strings.Compare(a.FacilityType, b.FacilityType),
			strings.Compare(a.FacilityName, b.FacilityName),
		)
	})
	return slices.Compact(facilities)
}
