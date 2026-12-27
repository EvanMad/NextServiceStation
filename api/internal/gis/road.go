package gis

import (
	"cmp"
	"math"
	"slices"
)

const (
	milesPerDegree = 69.1 // Of latitude
	// The longest gap to cross where a road stops being a motorway for a while. The A1(M) has one of
	// about 65 miles.
	maxGap = 80
)

// segment is a short straight piece of a carriageway, going the way the traffic does
type segment struct {
	motorway string
	from, to Point
}

// vector is how many miles east and north one point is from another
type vector struct{ east, north float64 }

func between(from, to Point) vector {
	return vector{
		east:  (to.Lon - from.Lon) * milesPerDegree * math.Cos(from.Lat*math.Pi/180),
		north: (to.Lat - from.Lat) * milesPerDegree,
	}
}

func (v vector) length() float64        { return math.Hypot(v.east, v.north) }
func (v vector) dot(w vector) float64   { return v.east*w.east + v.north*w.north }
func (v vector) cross(w vector) float64 { return v.east*w.north - v.north*w.east }

// angle is how far apart two directions are, from 0 to 180 degrees
func (v vector) angle(w vector) float64 {
	return math.Abs(math.Atan2(v.cross(w), v.dot(w))) * 180 / math.Pi
}

func (s segment) direction() vector { return between(s.from, s.to) }

// nearest finds how far a point is from the segment, and how far along it that is, both in miles
func (s segment) nearest(point Point) (away, along float64) {
	direction, toPoint := s.direction(), between(s.from, point)
	length := direction.length()
	along = min(max(toPoint.dot(direction)/length, 0), length)
	east, north := direction.east/length*along, direction.north/length*along
	return math.Hypot(toPoint.east-east, toPoint.north-north), along
}

// onLeft reports whether the point is on the left of the segment, like services on our side of the road
func (s segment) onLeft(point Point) bool {
	return s.direction().cross(between(s.from, point)) > 0
}

// findSegment finds the segment with the lowest score, or -1 if there are none. A negative score
// rules a segment out.
func findSegment(road []segment, score func(segment) float64) int {
	best, lowest := -1, math.Inf(1)
	for i, s := range road {
		if score := score(s); score >= 0 && score < lowest {
			best, lowest = i, score
		}
	}
	return best
}

// whereWeAre finds the segment we're driving on. The nearest could be the other carriageway, or a
// road we're crossing, so being a degree off our direction counts the same as being 2 metres away.
func whereWeAre(roads []segment, loc0, loc1 Point) int {
	heading := between(loc0, loc1)
	return findSegment(roads, func(s segment) float64 {
		away, _ := s.nearest(loc1)
		return away*1609 + 2*heading.angle(s.direction())
	})
}

// followRoad drives along the road from a segment, and returns the miles to the start of each segment
// we can get to
func followRoad(road []segment, start int, miles float64) map[int]float64 {
	from := map[Point][]int{}
	to := map[Point]bool{}
	for i, s := range road {
		from[s.from] = append(from[s.from], i)
		to[s.to] = true
	}

	reached := map[int]float64{start: miles}
	queue := []int{start}
	for len(queue) > 0 {
		end := -1 // The furthest place we run out of road, as some spurs end sooner
		for len(queue) > 0 {
			i := queue[0]
			queue = queue[1:]
			miles := reached[i] + road[i].direction().length()
			if len(from[road[i].to]) == 0 && (end < 0 || reached[i] > reached[end]) {
				end = i
			}
			for _, next := range from[road[i].to] {
				if before, ok := reached[next]; !ok || miles < before {
					reached[next] = miles
					queue = append(queue, next)
				}
			}
		}

		if end < 0 {
			break
		}

		// The motorway could carry on further ahead, like the M25 does after the Dartford Crossing
		last := road[end]
		next := findSegment(road, func(s segment) float64 {
			gap := between(last.to, s.from)
			if to[s.from] || gap.length() > maxGap ||
				last.direction().angle(gap) > 90 || last.direction().angle(s.direction()) > 90 {
				return -1
			}
			return gap.length()
		})
		if next < 0 {
			break
		}
		if _, ok := reached[next]; ok {
			break
		}
		reached[next] = reached[end] + last.direction().length() + between(last.to, road[next].from).length()
		queue = append(queue, next)
	}
	return reached
}

// StationsAhead lists the services we'll get to if we stay on this road, nearest first. The distance
// to each is in miles along the road.
func StationsAhead(road []segment, stations []ServiceStation, loc0, loc1 Point, limit int) []ServiceStation {
	ahead := []ServiceStation{}
	start := whereWeAre(road, loc0, loc1)
	if start < 0 || loc0 == loc1 {
		return ahead
	}
	_, along := road[start].nearest(loc1)
	reached := followRoad(road, start, -along)

	for _, station := range stations {
		services, side := splitSide(station.Name)
		station.Distance = math.Inf(1)
		// Services are on the left of their carriageway. The ones without a side are for both, so also
		// look for the carriageway that has them on the right.
		for _, left := range []bool{true, false} {
			if !left && side != "" {
				continue
			}
			i := findSegment(road, func(s segment) float64 {
				if s.onLeft(station.Geom) != left {
					return -1
				}
				away, _ := s.nearest(station.Geom)
				return away
			})
			if miles, ok := reached[i]; ok {
				_, along := road[i].nearest(station.Geom)
				if miles+along >= 0 {
					station.Distance = min(station.Distance, miles+along)
				}
			}
		}
		if math.IsInf(station.Distance, 1) {
			continue
		}
		station.Facilities = reachableFacilities(station, stations)
		station.Name = services
		station.Crossing = "" // Only needed to find the facilities
		ahead = append(ahead, station)
	}

	slices.SortFunc(ahead, func(a, b ServiceStation) int { return cmp.Compare(a.Distance, b.Distance) })
	return ahead[:min(limit, len(ahead))]
}
