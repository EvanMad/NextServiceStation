package gis

import (
	"slices"
	"testing"
)

func TestGetDirection(t *testing.T) {
	hiltonPark := ServiceStation{Name: "Hilton Park", Geom: Point{Lat: 52.6427, Lon: -2.0591}}
	corley := ServiceStation{Name: "Corley", Geom: Point{Lat: 52.4722, Lon: -1.548}}
	stafford := ServiceStation{Name: "Stafford", Geom: Point{Lat: 52.8844, Lon: -2.1708}}
	keele := ServiceStation{Name: "Keele", Geom: Point{Lat: 52.9939, Lon: -2.2905}}
	stations := []ServiceStation{keele, corley, stafford, hiltonPark}

	tests := []struct {
		name       string
		loc0, loc1 Point
		limit      int
		expected   []string
	}{
		{
			// Just short of Hilton Park, where the road bends away from it slightly
			name:     "M6 south, bending south-east",
			loc0:     Point{Lat: 52.6445544, Lon: -2.0569334},
			loc1:     Point{Lat: 52.643331, Lon: -2.0562882},
			limit:    5,
			expected: []string{"Hilton Park", "Corley"},
		},
		{
			name:     "M6 north, nearest first",
			loc0:     Point{Lat: 52.70, Lon: -2.10},
			loc1:     Point{Lat: 52.701, Lon: -2.1005},
			limit:    5,
			expected: []string{"Stafford", "Keele"},
		},
		{
			name:     "stops at the limit",
			loc0:     Point{Lat: 52.70, Lon: -2.10},
			loc1:     Point{Lat: 52.701, Lon: -2.1005},
			limit:    1,
			expected: []string{"Stafford"},
		},
		{
			name:     "not moving",
			loc0:     Point{Lat: 52.70, Lon: -2.10},
			loc1:     Point{Lat: 52.70, Lon: -2.10},
			limit:    5,
			expected: []string{},
		},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			names := []string{}
			for _, station := range GetDirection(stations, test.loc0, test.loc1, test.limit) {
				names = append(names, station.Name)
			}
			if !slices.Equal(names, test.expected) {
				t.Errorf("expected %v, but got %v", test.expected, names)
			}
		})
	}
}

func TestGetDirectionPicksOurSide(t *testing.T) {
	greggs, kfc := Facility{FacilityName: "Greggs"}, Facility{FacilityName: "KFC"}
	stations := []ServiceStation{
		{Name: "Hilton Park Northbound", Geom: Point{52.6432, -2.0574}, Crossing: "footbridge", Facilities: []Facility{greggs}},
		{Name: "Hilton Park Southbound", Geom: Point{52.6434, -2.0552}, Crossing: "footbridge", Facilities: []Facility{kfc}},
		{Name: "Stafford Northbound", Geom: Point{52.8842, -2.1706}, Facilities: []Facility{greggs}},
		{Name: "Stafford Southbound", Geom: Point{52.8730, -2.1613}, Facilities: []Facility{kfc}},
		{Name: "Killington Lake Southbound", Geom: Point{54.3144, -2.6353}},
		{Name: "Rugby", Geom: Point{52.4108, -1.2503}},
	}

	names := func(stations []ServiceStation) []string {
		names := []string{}
		for _, station := range stations {
			names = append(names, station.Name)
		}
		return names
	}

	north := GetDirection(stations, Point{52.60, -2.05}, Point{52.601, -2.0505}, 5)
	if expected := []string{"Hilton Park", "Stafford"}; !slices.Equal(names(north), expected) {
		t.Fatalf("expected %v, but got %v", expected, names(north))
	}
	if !slices.Equal(north[0].Facilities, []Facility{greggs}) || !slices.Equal(north[0].AcrossRoad, []Facility{kfc}) {
		t.Errorf("expected Greggs with KFC over the bridge, but got %+v", north[0])
	}
	if !slices.Equal(north[1].Facilities, []Facility{greggs}) || north[1].AcrossRoad != nil {
		t.Errorf("expected Greggs with no way across, but got %+v", north[1])
	}

	south := GetDirection(stations, Point{54.40, -2.60}, Point{54.399, -2.601}, 3)
	if expected := []string{"Killington Lake", "Stafford", "Hilton Park"}; !slices.Equal(names(south), expected) {
		t.Fatalf("expected %v, but got %v", expected, names(south))
	}
	if !slices.Equal(south[1].Facilities, []Facility{kfc}) {
		t.Errorf("expected the southbound KFC, but got %+v", south[1])
	}
}
