package gis

import (
	"testing"
)

func TestFromTextToPoint(t *testing.T) {
	tests := []struct {
		input    string
		expected Point
		err      bool
	}{
		{
			input:    "LINESTRING(-1.7494674 52.5582538,-1.7476485 52.5579839)",
			expected: Point{Lat: 52.5582538, Lon: -1.7494674},
			err:      false,
		},
		{
			input:    "LINESTRING(10.123456 20.654321, 30.123456 40.654321)",
			expected: Point{Lat: 20.654321, Lon: 10.123456},
			err:      false,
		},
		{
			input:    "LINESTRING(-1.0 2.0)",
			expected: Point{Lat: 2.0, Lon: -1.0},
			err:      false,
		},
		{
			input:    "LINESTRING(invalid, coordinates)",
			expected: Point{},
			err:      true,
		},
		{
			input:    "INVALID_FORMAT",
			expected: Point{},
			err:      true,
		},
	}

	for _, test := range tests {
		t.Run(test.input, func(t *testing.T) {
			point, err := FromTextToPoint(test.input)

			// Check if the error status matches the expected result
			if test.err && err == nil {
				t.Errorf("expected error but got nil")
			} else if !test.err && err != nil {
				t.Errorf("expected no error but got: %v", err)
			}

			// If no error is expected, check if the point matches the expected value
			if !test.err && point != test.expected {
				t.Errorf("expected %v, but got %v", test.expected, point)
			}
		})
	}
}
