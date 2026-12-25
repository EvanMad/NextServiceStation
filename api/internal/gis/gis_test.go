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
