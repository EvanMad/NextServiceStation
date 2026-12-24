import { Location } from "./types/location";
import { parsePlaces, Places } from "./utils/places";

export interface Station extends Places {
  name: string;
  motorway: string;
  miles: number;
  /** Pence per litre, or null when the operator doesn't publish it. */
  petrol: number | null;
  diesel: number | null;
}

interface ApiStation {
  Name: string;
  Geom: { Lat: number; Lon: number };
  Motorway: string;
  Distance: number;
  Price1: number;
  Price2: number;
  facilities: { facility_type: string; facility_name: string }[] | null;
}

const toPoint = ({ latitude, longitude }: Location) => ({
  lat: latitude,
  lon: longitude,
});

/** The next services ahead, nearest first. Empty when there are none. */
export const fetchStations = async (
  [first, second]: [Location, Location],
  demoMode: boolean,
): Promise<Station[]> => {
  const response = await fetch(`${import.meta.env.VITE_API_URL}/nss`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      loc0: toPoint(first),
      loc1: toPoint(second),
      demoMode,
    }),
  }).catch(() => {
    throw new Error("Couldn't connect. Check your signal, then try again.");
  });

  if (response.status === 404) return [];
  if (!response.ok) {
    throw new Error("Something went wrong at our end. Try again in a minute.");
  }

  const { stations }: { stations: ApiStation[] } = await response.json();
  if (stations.length === 0) return [];

  // The furthest services gives a steadier heading than two close GPS fixes.
  const { Lat, Lon } = stations[stations.length - 1].Geom;
  const heading = { latitude: Lat, longitude: Lon };

  return stations.map((station) => ({
    name: station.Name,
    motorway: station.Motorway,
    miles: station.Distance,
    petrol: station.Price1 || null,
    diesel: station.Price2 || null,
    ...parsePlaces(
      (station.facilities ?? []).map((facility) => facility.facility_name),
      second,
      heading,
    ),
  }));
};
