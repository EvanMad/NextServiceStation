import { useState } from "react";
import { LocationPrompt } from "./components/LocationPrompt";
import { ServiceStationCard } from "./components/ServiceStationCard";
import { StationDetails } from "./components/StationDetails";
import { Modal } from "./components/Modal";
import { ServiceStation } from "./types/types";
import { Location } from "./types/location";
import { Navigation2, Circle, RefreshCcw } from "lucide-react";
import { getLocationPair } from "./utils/location";

interface StationFromAPI {
  Name: string;
  Geom: {
    Lat: number;
    Lon: number;
  };
  WKT: string;
  Motorway: string;
  Distance: number;
  Price1: number;
  Price2: number;
  facilities: {
    facility_type: string;
    facility_name: string;
  }[];
}

export default function App() {
  const [showLocationPrompt, setShowLocationPrompt] = useState(true);
  const [selectedStation, setSelectedStation] = useState<ServiceStation | null>(
    null,
  );
  const [locations, setLocations] = useState<[Location, Location] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nextStation, setNextStation] = useState<ServiceStation[] | null>(null);

  // Journey progress calculation
  const currentDistance = 10;
  const totalJourneyDistance = 100;
  const currentPosition = (currentDistance / totalJourneyDistance) * 100;

  const handleLocationGranted = async (firstLocation: Location) => {
    try {
      setLoading(true);
      setError(null);

      // Get the second location after 500ms
      const [_, secondLocation] = await getLocationPair(500);
      const locationPair: [Location, Location] = [
        firstLocation,
        secondLocation,
      ];

      setLocations(locationPair);
      setShowLocationPrompt(false);
      await handleFindNextStation(locationPair);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to get location pair",
      );
      setShowLocationPrompt(true);
    } finally {
      setLoading(false);
    }
  };

  const handleFindNextStation = async (locations: [Location, Location]) => {
    try {
      setLoading(true);
      setError(null);

      const [firstLocation, secondLocation] = locations;
      const API_URL = import.meta.env.VITE_API_URL;

      const requestBody = {
        loc0: {
          lon: firstLocation.longitude,
          lat: firstLocation.latitude,
        },
        loc1: {
          lon: secondLocation.longitude,
          lat: secondLocation.latitude,
        },
      };

      const response = await fetch(`${API_URL}/nss`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData?.message ||
            response.statusText ||
            "Failed to fetch next service station",
        );
      }

      const data: { stations: StationFromAPI[] } = await response.json();
      const mappedStations: ServiceStation[] = data.stations.map(
        (apiStation) => ({
          id: apiStation.WKT,
          name: apiStation.Name,
          latitude: apiStation.Geom.Lat,
          longitude: apiStation.Geom.Lon,
          motorway: apiStation.Motorway,
          distance: apiStation.Distance,
          price_1: apiStation.Price1,
          price_2: apiStation.Price2,
          facilities: apiStation.facilities,
        }),
      );

      setNextStation(mappedStations);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "An unknown error occurred",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    if (locations) {
      await handleFindNextStation(locations);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <LocationPrompt
        isOpen={showLocationPrompt}
        onLocationGranted={handleLocationGranted}
      />

      {!showLocationPrompt && (
        <div className="container max-w-2xl mx-auto p-4 py-6 flex-1">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-primary/10">
                <Navigation2 className="w-5 h-5 text-primary" />
              </div>
              <h1 className="text-2xl font-semibold">
                NextServiceStation.co.uk
              </h1>
            </div>

            <button
              onClick={handleRefresh}
              disabled={loading}
              className="p-2 rounded-full bg-primary/10 text-primary hover:bg-primary/20 disabled:opacity-50 disabled:cursor-not-allowed"
              title="Refresh Data"
            >
              <RefreshCcw
                className={`w-5 h-5 ${loading ? "animate-spin" : ""}`}
              />
            </button>
          </div>

          {loading && (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
              <p className="mt-4 text-muted-foreground">
                Finding service stations...
              </p>
            </div>
          )}

          {error && (
            <div className="bg-destructive/10 text-destructive px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          {!loading && locations && (
            <div className="relative">
              <div className="absolute left-0 top-0 bottom-0 w-10 flex flex-col items-center">
                <div className="absolute top-0 bottom-0 w-0.5 left-1/2 -translate-x-1/2 overflow-hidden">
                  <div
                    className="absolute inset-0 bg-gradient-to-b from-transparent via-gray-300 to-transparent"
                    style={{
                      background:
                        "linear-gradient(to bottom, transparent 0%, rgba(209, 213, 219, 1) 10%, rgba(209, 213, 219, 1) 95%, transparent 100%)",
                    }}
                  />
                  <div
                    className="absolute left-0 right-0 bg-gradient-to-b from-transparent via-primary to-transparent"
                    style={{
                      top: "0%",
                      bottom: `${100 - currentPosition}%`,
                      transition: "all 0.3s ease",
                      background:
                        "linear-gradient(to bottom, transparent 0%, var(--primary) 5%, var(--primary) 90%, transparent 100%)",
                    }}
                  />
                </div>

                <div className="absolute top-0 left-0 right-0 h-full">
                  <div
                    className="absolute w-6 h-6 flex items-center justify-center z-10"
                    style={{
                      top: `${currentPosition}%`,
                      left: "50%",
                      transform: "translate(-50%, -50%)",
                    }}
                  >
                    <div className="w-4 h-4 bg-white border-2 border-primary rounded-full flex items-center justify-center">
                      <div className="w-2 h-2 bg-primary rounded-full"></div>
                    </div>
                  </div>

                  {nextStation?.map((station, index) => (
                    <div
                      key={station.name}
                      className="absolute w-6 h-6 flex items-center justify-center z-10"
                      style={{
                        top: `${(index + 1) * (100 / (nextStation.length + 1))}%`,
                        left: "50%",
                        transform: "translate(-50%, -50%)",
                      }}
                    >
                      <Circle
                        className="w-3 h-3 text-gray-300 fill-white"
                        strokeWidth={2}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="relative pl-12 space-y-4">
                {nextStation && nextStation.length > 0 ? (
                  nextStation.map((station, index) => (
                    <div key={station.name} className="relative">
                      <ServiceStationCard
                        station={station}
                        isSelected={selectedStation?.name === station.name}
                        onClick={() => setSelectedStation(station)}
                      />
                    </div>
                  ))
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    No service stations available.
                  </div>
                )}
              </div>
            </div>
          )}

          <Modal
            isOpen={!!selectedStation}
            onClose={() => setSelectedStation(null)}
          >
            {selectedStation && (
              <StationDetails
                station={selectedStation}
                onClose={() => setSelectedStation(null)}
              />
            )}
          </Modal>
        </div>
      )}

      <footer className="bg-gray-800 text-white text-center py-4 mt-auto">
        <p>
          Made by{" "}
          <a
            href="https://evanmadurai.co.uk"
            className="text-blue-300 hover:text-blue-200"
            target="_blank"
            rel="noopener noreferrer"
          >
            Evan Madurai
          </a>
        </p>
      </footer>
    </div>
  );
}
