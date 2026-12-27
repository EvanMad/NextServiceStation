import { Location } from "./types/location";
import { parsePlaces, Places } from "./utils/places";

export interface Station extends Places {
  name: string;
  motorway: string;
  miles: number;
  /** Pence per litre, or null when the operator doesn't publish it. */
  petrol: number | null;
  diesel: number | null;
  /** Staffed places only on the other side of the road, if you can walk there. */
  acrossRoad: string[];
  crossing: "footbridge" | "subway" | null;
}

interface ApiFacility {
  facility_type: string;
  facility_name: string;
}

interface ApiStation {
  Name: string;
  Geom: { Lat: number; Lon: number };
  Motorway: string;
  Distance: number;
  Price1: number;
  Price2: number;
  facilities: ApiFacility[] | null;
  crossing?: "footbridge" | "subway";
  across_road?: ApiFacility[];
}

const toPoint = ({ latitude, longitude }: Location) => ({
  lat: latitude,
  lon: longitude,
});

const placesIn = (facilities?: ApiFacility[] | null) =>
  parsePlaces((facilities ?? []).map((facility) => facility.facility_name));

/** The next services ahead, nearest first. Empty when there are none. */
export const fetchStations = async ([first, second]: [
  Location,
  Location,
]): Promise<Station[]> => {
  const response = await fetch(`${import.meta.env.VITE_API_URL}/nss`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      loc0: toPoint(first),
      loc1: toPoint(second),
    }),
  }).catch(() => {
    throw new Error("Couldn't connect. Check your signal, then try again.");
  });

  if (response.status === 404) return [];
  if (!response.ok) {
    throw new Error("Something went wrong at our end. Try again in a minute.");
  }

  const { stations }: { stations: ApiStation[] } = await response.json();
  return stations.map((station) => {
    const ours = placesIn(station.facilities);
    return {
      name: station.Name,
      motorway: station.Motorway,
      miles: station.Distance,
      petrol: station.Price1 || null,
      diesel: station.Price2 || null,
      ...ours,
      acrossRoad: placesIn(station.across_road).staffed.filter(
        (place) => !ours.staffed.includes(place),
      ),
      crossing: station.crossing ?? null,
    };
  });
};
