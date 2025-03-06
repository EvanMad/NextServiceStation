package main

import (
	"evan/nss/cron"
	"evan/nss/db"
	"evan/nss/gis"
	"fmt"
	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/go-co-op/gocron/v2"
	_ "github.com/lib/pq"
	"log"
)

type NSSRequest struct {
	Loc0     gis.Point `json:"loc0" binding:"required"`
	Loc1     gis.Point `json:"loc1" binding:"required"`
	DemoMode bool      `json:"demoMode"`
}

func main() {

	s, err := gocron.NewScheduler()
	if err != nil {
		log.Fatal(err)
	}
	job, err := s.NewJob(
		gocron.DailyJob(
			1,
			gocron.NewAtTimes(
				gocron.NewAtTime(3, 0, 0),
			),
		),
		gocron.NewTask(
			cron.RunFuelScript,
		),
	)
	if err != nil {
		log.Fatal(err)
	}
	fmt.Println(job.ID())

	s.Start()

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

	// Start server
	err = r.Run(":8080")
	if err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
