package gis

import (
	"fmt"
	"math"
	"strconv"
	"strings"
)

func ParseFloat(s string) float64 {
	var val float64
	_, err := fmt.Sscanf(s, "%f", &val)
	if err != nil {
		return 0
	}
	return val
}

func FromTextToPoint(s string) (Point, error) {
	// Remove "LINESTRING(" and ")"
	s = strings.TrimPrefix(s, "POINT(")
	s = strings.TrimSuffix(s, ")")

	// Split the string by commas to get each coordinate pair
	coords := strings.Split(s, ",")

	if len(coords) < 1 {
		return Point{}, fmt.Errorf("invalid LINESTRING format")
	}

	// Split the first coordinate pair by space to get latitude and longitude
	coordPair := strings.Split(coords[0], " ")
	if len(coordPair) != 2 {
		return Point{}, fmt.Errorf("invalid coordinate format")
	}

	// Convert the strings to float64
	lon, err := strconv.ParseFloat(coordPair[0], 64)
	if err != nil {
		return Point{}, fmt.Errorf("invalid longitude: %v", err)
	}

	lat, err := strconv.ParseFloat(coordPair[1], 64)
	if err != nil {
		return Point{}, fmt.Errorf("invalid latitude: %v", err)
	}

	// Return the Point struct
	return Point{Lat: lat, Lon: lon}, nil
}

func calculateDistance(p1, p2 Point) float64 {
	// A simple Euclidean distance calculation.  For more accurate
	// distances on the Earth's surface, especially over longer distances,
	// use the Haversine formula (or similar), or better yet, use your
	// database's spatial functions (like ST_Distance if you're using PostGIS).
	latDiff := p1.Lat - p2.Lat
	lonDiff := p1.Lon - p2.Lon
	return math.Sqrt(latDiff*latDiff + lonDiff*lonDiff)
}
