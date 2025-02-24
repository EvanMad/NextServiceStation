package main

import (
	"database/sql"
	"fmt"
	"log"
	"net/http"
	"time"

	"evan/nss/gis"

	"github.com/gin-gonic/gin"
)

func HandleStatus(c *gin.Context) {
	c.JSON(200, gin.H{
		"STATUS": "UP",
	})
}

func HandleNSS(c *gin.Context, db *sql.DB) {
	start := time.Now()

	var req NSSRequest

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	log.Printf("Received NSS request: %+v", req)

	// Debug coords
	// 53.616683, -1.551628
	// 53.616568, -1.551672
	req.Loc0.Lat = 53.616683
	req.Loc0.Lon = -1.551628
	req.Loc1.Lat = 53.616568
	req.Loc1.Lon = -1.551672

	motorway, err := gis.GetNearestMotorwayWithStations(db, req.Loc0.Lat, req.Loc0.Lon)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	movingTowards := gis.GetDirection(motorway.ServiceStations, req.Loc0, req.Loc1, 5)

	fmt.Printf("query took %d ns\n", time.Since(start))
	c.JSON(http.StatusOK, gin.H{"stations": movingTowards})
}

func HandleNSSManual(c *gin.Context, db *sql.DB) {
	start := time.Now()

	var req NSSManualRequest

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	log.Printf("Received manual NSS request: %+v", req)

	motorway, err := gis.GetMotorwayByName(db, req.Motorway)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Process stations based on direction
	stations, err := gis.GetStationsByDirection(motorway.ServiceStations, req.Direction, 5)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	fmt.Printf("manual query took %d ns\n", time.Since(start))
	c.JSON(http.StatusOK, gin.H{"stations": stations})
}

func HandleGetMotorways(c *gin.Context, db *sql.DB) {
	motorways, err := gis.GetAllMotorways(db)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"motorways": motorways})
}
