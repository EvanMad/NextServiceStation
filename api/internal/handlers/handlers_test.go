package handlers

import (
	"database/sql"
	"encoding/json"
	"log"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"
	_ "github.com/lib/pq"
)

func post(db *sql.DB, body string) *httptest.ResponseRecorder {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.POST("/nss", func(c *gin.Context) { HandleNSS(c, db) })
	w := httptest.NewRecorder()
	r.ServeHTTP(w, httptest.NewRequest(http.MethodPost, "/nss", strings.NewReader(body)))
	return w
}

func TestHandleNSSRejectsBadRequests(t *testing.T) {
	tests := map[string]string{
		"not json":       `nope`,
		"empty":          `{}`,
		"one location":   `{"loc0":{"lat":53.6,"lon":-1.5}}`,
		"not on Earth":   `{"loc0":{"lat":500,"lon":0},"loc1":{"lat":500,"lon":1}}`,
		"lon off Earth":  `{"loc0":{"lat":53,"lon":-181},"loc1":{"lat":53,"lon":-181}}`,
		"far too long":   `{"loc0":` + strings.Repeat(" ", 5<<10) + `{"lat":53,"lon":-1},"loc1":{"lat":53,"lon":-1}}`,
		"text for a lat": `{"loc0":{"lat":"x","lon":0},"loc1":{"lat":1,"lon":1}}`,
	}
	for name, body := range tests {
		t.Run(name, func(t *testing.T) {
			// No database: a bad request should never get that far
			if w := post(nil, body); w.Code != http.StatusBadRequest {
				t.Errorf("expected 400, but got %d: %s", w.Code, w.Body)
			}
		})
	}
}

// Where someone is stays out of the logs
func TestHandleNSSKeepsLocationsPrivate(t *testing.T) {
	db := testDB(t)
	var logs strings.Builder
	log.SetOutput(&logs)
	t.Cleanup(func() { log.SetOutput(os.Stderr) })

	post(db, `{"loc0":{"lat":53.6123,"lon":-1.5},"loc1":{"lat":53.5987,"lon":-1.5}}`)
	if strings.Contains(logs.String(), "53.6123") || strings.Contains(logs.String(), "53.5987") {
		t.Errorf("location was logged: %s", logs.String())
	}
}

// Needs a PostGIS database it can fill, given by TEST_DATABASE_URL. CI provides one.
func testDB(t *testing.T) *sql.DB {
	url := os.Getenv("TEST_DATABASE_URL")
	if url == "" {
		t.Skip("TEST_DATABASE_URL is not set")
	}
	db, err := sql.Open("postgres", url)
	if err != nil {
		t.Fatal(err)
	}
	// Temporary tables belong to one connection, and hide any real ones with the same name
	db.SetMaxOpenConns(1)
	t.Cleanup(func() { _ = db.Close() })

	_, err = db.Exec(`
		CREATE EXTENSION IF NOT EXISTS postgis;
		CREATE TEMP TABLE motorways (id SERIAL, motorway TEXT, way_id BIGINT, geom GEOMETRY(Point, 4326));
		CREATE TEMP TABLE service_stations (name TEXT, geom GEOMETRY(Point, 4326), motorway TEXT);
		CREATE TEMP TABLE fuel_prices (service_station_name TEXT, price_1 REAL, price_2 REAL);
		CREATE TEMP TABLE facilities (location TEXT, facility_type TEXT, facility_name TEXT);

		INSERT INTO motorways (motorway, way_id, geom) VALUES
			('M1', 1, ST_SetSRID(ST_MakePoint(53.8, -1.5), 4326)),
			('M1', 1, ST_SetSRID(ST_MakePoint(53.6, -1.5), 4326)),
			('M1', 1, ST_SetSRID(ST_MakePoint(53.2, -1.5), 4326)),
			('M50', 2, ST_SetSRID(ST_MakePoint(52.0, -2.4), 4326)),
			('M50', 2, ST_SetSRID(ST_MakePoint(52.1, -2.4), 4326)),
			('M80', 3, ST_SetSRID(ST_MakePoint(55.8, -4.0), 4326)),
			('M80', 3, ST_SetSRID(ST_MakePoint(56.1, -4.0), 4326));
		INSERT INTO service_stations VALUES
			('Priced', ST_SetSRID(ST_MakePoint(-1.5, 53.5), 4326), 'M1'),
			('No diesel', ST_SetSRID(ST_MakePoint(-1.5, 53.4), 4326), 'M1'),
			('No price', ST_SetSRID(ST_MakePoint(-1.5, 53.3), 4326), 'M1'),
			('Behind', ST_SetSRID(ST_MakePoint(-1.5, 53.7), 4326), 'M1'),
			('Shared', ST_SetSRID(ST_MakePoint(-4.0, 56.0), 4326), 'M9/M80');
		INSERT INTO fuel_prices VALUES ('Priced', 150.5, 160.5), ('No diesel', 151, NULL);
		INSERT INTO facilities VALUES ('Priced', 'restaurants', 'Greggs'), ('Priced', 'shops', 'WHSmith');
	`)
	if err != nil {
		t.Fatal(err)
	}
	return db
}

func TestHandleNSS(t *testing.T) {
	db := testDB(t)

	type station struct {
		Name           string
		Price1, Price2 float64
		Facilities     []struct {
			Name string `json:"facility_name"`
		} `json:"facilities"`
	}
	get := func(t *testing.T, body string) []station {
		t.Helper()
		w := post(db, body)
		var res struct{ Stations []station }
		if err := json.Unmarshal(w.Body.Bytes(), &res); err != nil || w.Code != http.StatusOK {
			t.Fatalf("expected stations, but got %d: %s", w.Code, w.Body)
		}
		return res.Stations
	}

	t.Run("lists what is ahead, nearest first, whatever prices are missing", func(t *testing.T) {
		got := get(t, `{"loc0":{"lat":53.6,"lon":-1.5},"loc1":{"lat":53.599,"lon":-1.5}}`)
		if len(got) != 3 || got[0].Name != "Priced" || got[1].Name != "No diesel" || got[2].Name != "No price" {
			t.Fatalf("wrong stations: %+v", got)
		}
		if got[0].Price1 != 150.5 || got[0].Price2 != 160.5 || got[1].Price1 != 151 || got[1].Price2 != 0 || got[2].Price1 != 0 {
			t.Errorf("wrong prices: %+v", got)
		}
		if len(got[0].Facilities) != 2 || len(got[1].Facilities) != 0 {
			t.Errorf("wrong facilities: %+v", got)
		}
	})

	t.Run("finds services shared by two motorways", func(t *testing.T) {
		got := get(t, `{"loc0":{"lat":55.9,"lon":-4.0},"loc1":{"lat":55.901,"lon":-4.0}}`)
		if len(got) != 1 || got[0].Name != "Shared" {
			t.Errorf("wrong stations: %+v", got)
		}
	})

	t.Run("lists both sides together when there's a footbridge", func(t *testing.T) {
		if _, err := db.Exec(`
			ALTER TABLE pg_temp.service_stations ADD COLUMN crossing TEXT;
			INSERT INTO motorways (motorway, way_id, geom) VALUES
				('M6', 4, ST_SetSRID(ST_MakePoint(52.5, -2.0), 4326)),
				('M6', 4, ST_SetSRID(ST_MakePoint(52.8, -2.0), 4326));
			INSERT INTO service_stations VALUES
				('Sided Northbound', ST_SetSRID(ST_MakePoint(-2.01, 52.7), 4326), 'M6', 'footbridge'),
				('Sided Southbound', ST_SetSRID(ST_MakePoint(-1.99, 52.7), 4326), 'M6', 'footbridge');
			INSERT INTO facilities VALUES
				('Sided Northbound', 'restaurants', 'Greggs'), ('Sided Southbound', 'restaurants', 'KFC');
		`); err != nil {
			t.Fatal(err)
		}
		got := get(t, `{"loc0":{"lat":52.6,"lon":-2.0},"loc1":{"lat":52.601,"lon":-2.0}}`)
		if len(got) != 1 || got[0].Name != "Sided" {
			t.Fatalf("wrong stations: %+v", got)
		}
		if len(got[0].Facilities) != 2 {
			t.Errorf("expected Greggs and KFC, but got %+v", got[0].Facilities)
		}
	})

	t.Run("404s on a motorway with no services", func(t *testing.T) {
		w := post(db, `{"loc0":{"lat":52.0,"lon":-2.4},"loc1":{"lat":52.0,"lon":-2.41}}`)
		if w.Code != http.StatusNotFound || !json.Valid(w.Body.Bytes()) {
			t.Errorf("expected a 404 with one JSON body, but got %d: %s", w.Code, w.Body)
		}
	})

	t.Run("keeps database errors private", func(t *testing.T) {
		if _, err := db.Exec(`DROP TABLE pg_temp.motorways`); err != nil {
			t.Fatal(err)
		}
		w := post(db, `{"loc0":{"lat":53.6,"lon":-1.5},"loc1":{"lat":53.5,"lon":-1.5}}`)
		if w.Code != http.StatusInternalServerError || strings.Contains(w.Body.String(), "motorways") {
			t.Errorf("expected a 500 without details, but got %d: %s", w.Code, w.Body)
		}
	})
}
