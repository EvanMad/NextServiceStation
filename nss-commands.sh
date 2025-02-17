function nss-db() {
  docker exec -it postgis_container psql -U admin -d gisdb
}
