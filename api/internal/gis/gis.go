package gis

import (
	"cmp"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"slices"
	"sort"
	"strings"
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
	// How you can walk to the services on the other side of the road: footbridge, subway or nothing
	Crossing string `json:"crossing,omitempty"`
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
	// Crossing is read through to_jsonb so this still works until the pipelines have added it.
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
                                        'crossing', to_jsonb(ss)->>'crossing',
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

// isOurSide reports whether you can use services on that side when going from one point to another
func isOurSide(side string, from, to Point) bool {
	switch side {
	case "Northbound":
		return to.Lat > from.Lat
	case "Southbound":
		return to.Lat < from.Lat
	case "Eastbound":
		return to.Lon > from.Lon
	case "Westbound":
		return to.Lon < from.Lon
	}
	return true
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

// GetDirection finds the services ahead that are on our side of the road, nearest first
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

	// The furthest services gives a steadier heading than two close locations
	furthest := movingTowards[len(movingTowards)-1].Geom

	ahead := []ServiceStation{}
	for _, station := range movingTowards {
		services, side := splitSide(station.Name)
		if len(ahead) == limit || !isOurSide(side, loc1, furthest) {
			continue
		}
		station.Facilities = reachableFacilities(station, stations)
		station.Name = services
		station.Crossing = "" // Only needed to find the facilities
		ahead = append(ahead, station)
	}

	return ahead
}
