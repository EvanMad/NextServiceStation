package main

import (
	"evan/nss/db"
	"evan/nss/gis"
	"fmt"
	"github.com/gin-gonic/gin"
	_ "github.com/lib/pq"
	"log"
	"net/http"
)

func main() {
	// Connect to PostGIS inside Docker
	db, err := db.ConnectDB()
	if err != nil {
		log.Fatalf("Failed to connect to DB: %v", err)
	}
	defer db.Close()

	r := gin.Default()

	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{
			"STATUS": "UP",
		})
	})

	r.GET("/nss", func(c *gin.Context) {
		c.JSON(200, gin.H{
			"STATUS": "UP",
		})
	})

	// Nearest motorway endpoint
	r.GET("/nearest-motorway", func(c *gin.Context) {
		lat := c.Query("lat")
		lon := c.Query("lon")

		var latitude, longitude float64
		if _, err := fmt.Sscanf(lat, "%f", &latitude); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid latitude"})
			return
		}
		if _, err := fmt.Sscanf(lon, "%f", &longitude); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid longitude"})
			return
		}

		motorway, err := gis.GetNearestMotorway(db, latitude, longitude)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not find nearest motorway"})
			return
		}

		ss, _ := gis.GetServiceStationsOnMotorway(db, motorway)
		_ = gis.GetServiceStationDistances(db, ss, gis.Point{Lat: latitude, Lon: longitude}, motorway)
		c.JSON(200, gin.H{})

		c.JSON(http.StatusOK, gin.H{"nearest_motorway": ss})
	})

	// Start server
	r.Run(":8080")
}
