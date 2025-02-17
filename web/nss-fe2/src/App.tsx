import { useState } from "react";
import { LocationPrompt } from "./components/LocationPrompt";
import { ServiceStationCard } from "./components/ServiceStationCard";
import { StationDetails } from "./components/StationDetails";
import { Modal } from "./components/Modal";
import { ServiceStation } from "./types/types";
import { Navigation2, Circle, RefreshCcw } from "lucide-react";

interface Location {
  latitude: number;
  longitude: number;
}

interface StationFromAPI { // Define the type for the API response
  Name: string;
  Geom: {
    Lat: number;
    Lon: number;
  };
  WKT: string;
  Motorway: string;
  Distance: number;
}

export default function App() {
  const [locationGranted, setLocationGranted] = useState(false);
  const [selectedStation, setSelectedStation] = useState<ServiceStation | null>(
    null,
  );
  const [locations, setLocations] = useState<Location[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nextStation, setNextStation] = useState<ServiceStation[] | null>(null);

  // Journey progress calculation
  const currentDistance = 15;
  const totalJourneyDistance = 100;
  const currentPosition = (currentDistance / totalJourneyDistance) * 100;

  const handleLocationGranted = async (locations: Location[]) => {
    setLocations(locations);
    setLocationGranted(true);
    await handleFindNextStation(locations);
  };

  const handleFindNextStation = async (locations: Location[]) => { // Expecting an array of locations
    try {
      setLoading(true);
      setError(null);

      if (!locations || locations.length < 2) {
        throw new Error("At least two locations are required.");
      }

      const [firstLocation, secondLocation] = locations; // Destructure safely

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

      const url = `${API_URL}/nss`;

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorData = await response.json();
        const errorMessage = errorData?.message || response.statusText || "Failed to fetch next service station";
        throw new Error(errorMessage);
      }

      const data: { stations: StationFromAPI[] } = await response.json(); // Type the response
      const mappedStations: ServiceStation[] = data.stations.map(apiStation => ({  // Map to ServiceStation type
        name: apiStation.Name,
        latitude: apiStation.Geom.Lat,
        longitude: apiStation.Geom.Lon,
        motorway: apiStation.Motorway,
        distance: apiStation.Distance,
        // ... any other properties your ServiceStation type needs
      }));

      setNextStation(mappedStations);
      console.log("Next stations data:", mappedStations);

    } catch (err) {
      setError(err instanceof Error ? err.message : "An unknown error occurred");
    } finally {
      setLoading(false);
    }
  };
  // Handle refresh button click
  const handleRefresh = () => {
    if (locations) {
      handleFindNextStation(locations);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {!locationGranted ? (
        <LocationPrompt onLocationGranted={handleLocationGranted} />
      ) : (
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

            {/* Refresh Button */}
            <button
              onClick={handleRefresh}
              className="p-2 rounded-full bg-primary/10 text-primary hover:bg-primary/20"
              title="Refresh Data"
            >
              <RefreshCcw className="w-5 h-5" />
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
              {/* Journey Progress Indicator */}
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
            className="text-primary hover:underline"
            target="_blank"
            rel="noopener noreferrer"
          >
            evanmadurai.co.uk
          </a>
        </p>
      </footer>
    </div>
  );
}
