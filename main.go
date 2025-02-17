package main

import (
	"evan/nss/db"
	"evan/nss/gis"
	"fmt"
	"github.com/gin-gonic/gin"
	_ "github.com/lib/pq"
	"log"
	"net/http"
	"time"
)

type NSSRequest struct {
	Loc0 gis.Point `json:"loc0" binding:"required"`
	Loc1 gis.Point `json:"loc1" binding:"required"`
}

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

	r.POST("/nss", func(c *gin.Context) {
		start := time.Now()

		var req NSSRequest

		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}

		log.Printf("Received NSS request: %+v", req)

		motorway, err := gis.GetNearestMotorwayWithStations(db, req.Loc0.Lat, req.Loc0.Lon)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		movingTowards := gis.GetDirection(motorway.ServiceStations, req.Loc0, req.Loc1, 5)

		fmt.Printf("query took %d ns\n", time.Since(start))
		c.JSON(http.StatusOK, gin.H{"stations": movingTowards})
	})

	// Nearest motorway endpoint
	//r.GET("/nearest-motorway", func(c *gin.Context) {
	//	lat := c.Query("lat")
	//	lon := c.Query("lon")
	//
	//	var latitude, longitude float64
	//	if _, err := fmt.Sscanf(lat, "%f", &latitude); err != nil {
	//		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid latitude"})
	//		return
	//	}
	//	if _, err := fmt.Sscanf(lon, "%f", &longitude); err != nil {
	//		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid longitude"})
	//		return
	//	}
	//
	//	motorway, err := gis.GetNearestMotorway(db, latitude, longitude)
	//	if err != nil {
	//		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not find nearest motorway"})
	//		return
	//	}
	//
	//	ss, _ := gis.GetServiceStationsOnMotorway(db, motorway)
	//	_ = gis.GetServiceStationDistances(db, ss, gis.Point{Lat: latitude, Lon: longitude})
	//	c.JSON(200, gin.H{})
	//
	//	c.JSON(http.StatusOK, gin.H{"nearest_motorway": ss})
	//})

	// Start server
	r.Run(":8080")
}
