package gis

import (
	"fmt"
	"math"
	"strconv"
	"strings"
)

// Valid reports whether the point is somewhere on Earth
func (p Point) Valid() bool {
	return math.Abs(p.Lat) <= 90 && math.Abs(p.Lon) <= 180
}

func ParseFloat(s string) float64 {
	var val float64
	_, err := fmt.Sscanf(s, "%f", &val)
	if err != nil {
		return 0
	}
	return val
}

// FromTextToPoint is a very janky solution for converting WKT (Well Known Text) GIS format to nss native go type
func FromTextToPoint(s string) (Point, error) {
	// Remove "POINT(" and ")"
	s = strings.TrimPrefix(s, "POINT(")
	s = strings.TrimSuffix(s, ")")

	// Split the string by commas to get each coordinate pair
	coords := strings.Split(s, ",")

	if len(coords) < 1 {
		return Point{}, fmt.Errorf("invalid POINT format")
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

// calculateDistance is for comparing distances, so it's in degrees of latitude. Lines of longitude
// get closer together away from the equator: in the UK they're only about 60% as far apart.
func calculateDistance(p1, p2 Point) float64 {
	latDiff := p1.Lat - p2.Lat
	lonDiff := (p1.Lon - p2.Lon) * math.Cos(p2.Lat*math.Pi/180)
	return math.Sqrt(latDiff*latDiff + lonDiff*lonDiff)
}
