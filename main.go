package main

import (
	"log"

	"evan/nss/db"
	"evan/nss/gis"
	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	_ "github.com/lib/pq"
)

type NSSRequest struct {
	Loc0 gis.Point `json:"loc0" binding:"required"`
	Loc1 gis.Point `json:"loc1" binding:"required"`
}

type NSSManualRequest struct {
	Motorway  string `json:"motorway" binding:"required"`
	Direction string `json:"direction" binding:"required"`
}

func main() {
	nssDB, err := db.ConnectDB()
	if err != nil {
		log.Fatalf("Failed to connect to DB: %v", err)
	}
	defer nssDB.Close()

	r := gin.Default()

	// Add CORS middleware
	config := cors.DefaultConfig()
	config.AllowAllOrigins = true
	config.AllowMethods = []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"}
	config.AllowHeaders = []string{"Origin", "Content-Type", "Accept", "Authorization"}

	r.Use(cors.New(config))

	r.GET("/health", HandleStatus)
	r.POST("/nss", func(c *gin.Context) {
		HandleNSS(c, nssDB)
	})
	r.POST("/nss/manual", func(c *gin.Context) {
		HandleNSSManual(c, nssDB)
	})
	r.GET("/motorways", func(c *gin.Context) {
		HandleGetMotorways(c, nssDB)
	})

	// Start server
	err = r.Run(":8080")
	if err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
