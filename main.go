package main

import (
	"log"

	"evan/nss/db"
	"evan/nss/gis"
	"github.com/gin-gonic/gin"
	_ "github.com/lib/pq"
)

type NSSRequest struct {
	Loc0 gis.Point `json:"loc0" binding:"required"`
	Loc1 gis.Point `json:"loc1" binding:"required"`
}

func main() {
	nssDB, err := db.ConnectDB()
	if err != nil {
		log.Fatalf("Failed to connect to DB: %v", err)
	}
	defer nssDB.Close()

	r := gin.Default()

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
