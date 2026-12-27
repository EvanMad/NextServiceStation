package gis

import (
	"math"
	"slices"
	"testing"
)

// drive makes a carriageway that goes through each point
func drive(points ...Point) []segment {
	road := []segment{}
	for i := range points[1:] {
		road = append(road, segment{motorway: "M1", from: points[i], to: points[i+1]})
	}
	return road
}

func names(stations []ServiceStation) []string {
	names := []string{}
	for _, station := range stations {
		names = append(names, station.Name)
	}
	return names
}

func TestStationsAhead(t *testing.T) {
	// Clockwise around London from Dartford, and back over the crossing
	orbital := drive(Point{51.43, 0.24}, Point{51.27, 0.0}, Point{51.31, -0.45}, Point{51.68, -0.3}, Point{51.68, 0.1}, Point{51.50, 0.27})
	aroundLondon := []ServiceStation{
		{Name: "Thurrock", Geom: Point{51.51, 0.275}},
		{Name: "South Mimms", Geom: Point{51.69, -0.22}},
		{Name: "Clacket Lane Westbound", Geom: Point{51.268, 0.0}},
		{Name: "Clacket Lane Eastbound", Geom: Point{51.278, 0.0}},
		{Name: "Cobham", Geom: Point{51.30, -0.40}},
	}

	// Up one side of the road and down the other, with a stretch that isn't a motorway
	straight := slices.Concat(
		drive(Point{52.0, -1.001}, Point{52.2, -1.001}, Point{52.4, -1.001}),
		drive(Point{52.8, -1.001}, Point{53.0, -1.001}),
		drive(Point{53.0, -1.0}, Point{52.8, -1.0}),
		drive(Point{52.4, -1.0}, Point{52.2, -1.0}, Point{52.0, -1.0}),
	)
	alongIt := []ServiceStation{
		{Name: "Far", Geom: Point{52.9, -1.01}},
		{Name: "Sided Northbound", Geom: Point{52.3, -1.005}},
		{Name: "Sided Southbound", Geom: Point{52.3, -0.995}},
		{Name: "Junction", Geom: Point{52.1, -0.99}},
	}

	tests := []struct {
		name       string
		road       []segment
		stations   []ServiceStation
		loc0, loc1 Point
		limit      int
		expected   []string
	}{
		{"follows a loop instead of cutting across it", orbital, aroundLondon, Point{51.67, -0.304}, Point{51.68, -0.299}, 5, []string{"South Mimms", "Thurrock", "Clacket Lane", "Cobham"}},
		{"stops at the limit", orbital, aroundLondon, Point{51.43, 0.24}, Point{51.42, 0.225}, 2, []string{"Clacket Lane", "Cobham"}},
		{"carries on after a gap", straight, alongIt, Point{52.05, -1.001}, Point{52.051, -1.001}, 5, []string{"Junction", "Sided", "Far"}},
		{"leaves out what we've passed", straight, alongIt, Point{52.2, -1.0}, Point{52.199, -1.0}, 5, []string{"Junction"}},
		{"knows our side when the other is nearer", straight, alongIt, Point{52.2, -1.0008}, Point{52.199, -1.0008}, 5, []string{"Junction"}},
		{"not moving", straight, alongIt, Point{52.2, -1.0}, Point{52.2, -1.0}, 5, []string{}},
		{"no road", nil, alongIt, Point{52.2, -1.0}, Point{52.199, -1.0}, 5, []string{}},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			got := names(StationsAhead(test.road, test.stations, test.loc0, test.loc1, test.limit))
			if !slices.Equal(got, test.expected) {
				t.Errorf("expected %v, but got %v", test.expected, got)
			}
		})
	}

	t.Run("measures along the road", func(t *testing.T) {
		// 10 miles north then 10 miles back down, to services beside where we started
		hairpin := drive(Point{52.0, -1.0}, Point{52.1447, -1.0}, Point{52.1447, -0.99}, Point{52.0, -0.99})
		got := StationsAhead(hairpin, []ServiceStation{{Name: "Loop Southbound", Geom: Point{52.0, -0.98}}}, Point{52.0, -1.0}, Point{52.0001, -1.0}, 5)
		if len(got) != 1 || math.Abs(got[0].Distance-20.4) > 0.1 {
			t.Errorf("expected 20.4 miles, but got %+v", got)
		}
	})
}

func TestStationsAheadPicksOurSide(t *testing.T) {
	greggs, kfc := Facility{FacilityName: "Greggs"}, Facility{FacilityName: "KFC"}
	road := slices.Concat(
		drive(Point{52.0, -1.001}, Point{53.0, -1.001}),
		drive(Point{53.0, -1.0}, Point{52.0, -1.0}),
	)
	stations := []ServiceStation{
		{Name: "Bridge Northbound", Geom: Point{52.3, -1.005}, Crossing: "footbridge", Facilities: []Facility{greggs}},
		{Name: "Bridge Southbound", Geom: Point{52.3, -0.995}, Crossing: "footbridge", Facilities: []Facility{kfc}},
		{Name: "Apart Northbound", Geom: Point{52.6, -1.005}, Facilities: []Facility{greggs}},
		{Name: "Apart Southbound", Geom: Point{52.6, -0.995}, Facilities: []Facility{kfc}},
		{Name: "One Way Southbound", Geom: Point{52.8, -0.995}},
	}

	north := StationsAhead(road, stations, Point{52.1, -1.001}, Point{52.101, -1.001}, 5)
	if expected := []string{"Bridge", "Apart"}; !slices.Equal(names(north), expected) {
		t.Fatalf("expected %v, but got %v", expected, names(north))
	}
	if !slices.Equal(north[0].Facilities, []Facility{greggs, kfc}) {
		t.Errorf("expected both sides of the footbridge, but got %+v", north[0])
	}
	if !slices.Equal(north[1].Facilities, []Facility{greggs}) {
		t.Errorf("expected only our side, but got %+v", north[1])
	}

	south := StationsAhead(road, stations, Point{52.9, -1.0}, Point{52.899, -1.0}, 5)
	if expected := []string{"One Way", "Apart", "Bridge"}; !slices.Equal(names(south), expected) {
		t.Fatalf("expected %v, but got %v", expected, names(south))
	}
	if !slices.Equal(south[1].Facilities, []Facility{kfc}) {
		t.Errorf("expected the southbound KFC, but got %+v", south[1])
	}
}

func TestWhereWeAre(t *testing.T) {
	north := segment{motorway: "M1", from: Point{52.0, -1.001}, to: Point{52.1, -1.001}}
	south := segment{motorway: "M1", from: Point{52.1, -1.0}, to: Point{52.0, -1.0}}
	crossing := segment{motorway: "M2", from: Point{52.05, -1.1}, to: Point{52.05, -0.9}}
	roads := []segment{north, south, crossing}

	// Right on top of the road we're crossing, and nearer to the other side than our own
	if got := whereWeAre(roads, Point{52.0492, -1.0004}, Point{52.05, -1.0004}); got != 0 {
		t.Errorf("expected to be going north, but got %d", got)
	}
	if got := whereWeAre(roads, Point{52.0508, -1.0006}, Point{52.05, -1.0006}); got != 1 {
		t.Errorf("expected to be going south, but got %d", got)
	}
}
