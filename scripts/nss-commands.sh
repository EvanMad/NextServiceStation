function nss-db() {
  docker exec -it postgis_container psql -U nss -d gisdb
}
