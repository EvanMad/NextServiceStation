package db

import "database/sql"

// Database connection function
func ConnectDB() (*sql.DB, error) {
	// Connection string matching Docker Compose settings
	connStr := "host=postgis_container user=admin password=admin123 dbname=gisdb sslmode=disable"
	return sql.Open("postgres", connStr)
}
