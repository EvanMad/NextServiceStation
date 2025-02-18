Currently legacy code imported from old version.

                    UPDATE fuel_prices
                    SET site_id = 'gcvkdnv246bk'
                    WHERE service_station_name = 'Abington'


def get_nearest_site(lat, lon, combined_data):
try:
stations = combined_data.get("stations", [])
if not stations:
return None  # Return None if no stations

        user_location = (lat, lon)
        nearest_station = None
        shortest_distance = float('inf')  # Initialize with infinity

        for station in stations:
            station_lat = station.get("latitude")
            station_long = station.get("longitude")

            if station_lat is None or station_long is None:
                continue

            station_location = (station_lat, station_long)
            distance = geodesic(user_location, station_location).kilometers

            if distance < shortest_distance:
                shortest_distance = distance
                nearest_station = station

        if nearest_station:
            return nearest_station.get("site_id")
        else:
            return None

    except Exception as e:
        print(f"Error in get_nearest_site: {e}")  # Print the error for debugging
        return None



# def fill_price_data(combined_data):
#     conn = connect_db()
#     cursor = conn.cursor()
#
#     cursor.execute("SELECT site_id FROM fuel_prices")
#     sites = cursor.fetchall()
#
#     for site in sites:
#         site_id = site[0]
#         prices = get_price(site_id, combined_data)
#         if prices:
#             cursor.execute("""
#                 UPDATE fuel_prices
#                 SET price_1 = %s, price_2 = %s
#                 WHERE site_id = %s
#             """, (prices.get('E10', 0), prices.get('B7', 0), site_id))
#
#     conn.commit()
#
#     if conn:
#         cursor.close()
#         conn.close()
