from geopy import distance

# loc0 = (55.21854,-3.410692)
# loc1 = (55.21944,-3.40944)

loc0 = (51.871263,0.203962)
loc1 = (51.871194,0.195694)

print(distance.distance(loc0, loc1).km)