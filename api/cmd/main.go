package main

import (
	"log"
	"net/http"
	"time"

	"evan/nss/internal/db"
	"evan/nss/internal/handlers"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	_ "github.com/lib/pq"
)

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

	r.GET("/health", handlers.HandleStatus)
	r.POST("/nss", func(c *gin.Context) {
		handlers.HandleNSS(c, nssDB)
	})

	// Start server
	server := &http.Server{
		Addr:    ":8080",
		Handler: r,
		// Without these, slow or idle connections are held open forever
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       2 * time.Minute,
	}
	if err := server.ListenAndServe(); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
