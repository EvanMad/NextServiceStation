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
	Loc0     gis.Point `json:"loc0" binding:"required"`
	Loc1     gis.Point `json:"loc1" binding:"required"`
	DemoMode bool      `json:"demoMode"`
}

func main() {
	nssDB, err := db.ConnectDB()
	if err != nil {
		log.Fatalf("Failed to connect to DB: %v", err)
	}
	defer func() {
		if err := nssDB.Close(); err != nil {
			log.Printf("Error closing DB: %v", err)
		}
	}()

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

	// Start server
	err = r.Run(":8080")
	if err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
