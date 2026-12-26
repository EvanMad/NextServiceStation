package handlers

import (
	"database/sql"
	"errors"
	"fmt"
	"log"
	"net/http"
	"time"

	"evan/nss/internal/gis"

	"github.com/gin-gonic/gin"
)

type NSSRequest struct {
	// Pointers, so that leaving one out is an error rather than a point at 0, 0
	Loc0     *gis.Point `json:"loc0" binding:"required"`
	Loc1     *gis.Point `json:"loc1" binding:"required"`
	DemoMode bool       `json:"demoMode"`
}

func HandleStatus(c *gin.Context) {
	c.JSON(200, gin.H{
		"STATUS": "UP",
	})
}

func HandleNSS(c *gin.Context, db *sql.DB) {
	start := time.Now()

	var req NSSRequest

	// Two locations fit in far less than this
	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, 4<<10)
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "loc0 and loc1 are required, each with a lat and lon"})
		return
	}
	if !req.Loc0.Valid() || !req.Loc1.Valid() {
		c.JSON(http.StatusBadRequest, gin.H{"error": "lat must be between -90 and 90, and lon between -180 and 180"})
		return
	}

	// Use demo coordinates if demo mode is enabled
	if req.DemoMode {
		// Demo coords (M1 motorway near Woolley Edge services)
		req.Loc0.Lat = 53.616683
		req.Loc0.Lon = -1.551628
		req.Loc1.Lat = 53.616568
		req.Loc1.Lon = -1.551672
		log.Printf("Demo mode enabled, using demo coordinates")
	}

	motorway, err := gis.GetNearestMotorwayWithStations(db, req.Loc0.Lat, req.Loc0.Lon)
	if errors.Is(err, gis.ErrNoServiceStations) {
		c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
		return
	} else if err != nil {
		// The details can describe the database, so keep them in our logs
		log.Printf("Error finding service stations: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not look up service stations"})
		return
	}
	movingTowards := gis.GetDirection(motorway.ServiceStations, *req.Loc0, *req.Loc1, 5)

	fmt.Printf("query took %d ns\n", time.Since(start))
	c.JSON(http.StatusOK, gin.H{"stations": movingTowards})
}
