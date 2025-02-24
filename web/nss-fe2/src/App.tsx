import { useState } from "react";
import { LocationPrompt } from "./components/LocationPrompt";
import { ServiceStationCard } from "./components/ServiceStationCard";
import { StationDetails } from "./components/StationDetails";
import { Modal } from "./components/Modal";
import { ServiceStation } from "./types/types";
import { Location } from "./types/location";
import { Navigation2, Circle, RefreshCcw, PlayCircle } from "lucide-react";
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
  const [demoMode, setDemoMode] = useState(false);

  // Journey progress calculation
  const currentDistance = 10;
  const totalJourneyDistance = 100;
  const currentPosition = (currentDistance / totalJourneyDistance) * 100;

  const handleLocationGranted = async (firstLocation: Location) => {
    try {
      setLoading(true);
      setError(null);
      setDemoMode(false);

      // Get the second location after 500ms
      const [_, secondLocation] = await getLocationPair(500);
      const locationPair: [Location, Location] = [
        firstLocation,
        secondLocation,
      ];

      setLocations(locationPair);
      setShowLocationPrompt(false);
      await handleFindNextStation(locationPair, false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to get location pair",
      );
      setShowLocationPrompt(true);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoMode = async () => {
    try {
      setLoading(true);
      setError(null);
      setDemoMode(true);
      
      // Create dummy locations for the demo mode
      const dummyLocation1: Location = {
        latitude: 0,
        longitude: 0,
      };
      const dummyLocation2: Location = {
        latitude: 0,
        longitude: 0,
      };
      
      const locationPair: [Location, Location] = [
        dummyLocation1,
        dummyLocation2,
      ];
      
      setLocations(locationPair);
      setShowLocationPrompt(false);
      await handleFindNextStation(locationPair, true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to start demo mode",
      );
      setShowLocationPrompt(true);
    } finally {
      setLoading(false);
    }
  };

  const handleFindNextStation = async (locations: [Location, Location], isDemoMode: boolean = demoMode) => {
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
        demoMode: isDemoMode
      };

      const response = await fetch(`${API_URL}/nss`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        if (response.status === 404) {
          setNextStation([]);
          return;
        }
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

  const handleReset = () => {
    setShowLocationPrompt(true);
    setDemoMode(false);
    setLocations(null);
    setNextStation(null);
    setError(null);
  };

  return (
    <div className="bg-gradient-to-b from-gray-50 to-gray-100 flex flex-col h-[100dvh] overflow-hidden">
      <LocationPrompt
        isOpen={showLocationPrompt}
        onLocationGranted={handleLocationGranted}
        onDemoMode={handleDemoMode}
      />

      {!showLocationPrompt && (
        <div className="container max-w-2xl mx-auto px-3 sm:px-4 pt-4 sm:pt-6 pb-0 flex flex-col flex-grow overflow-hidden">
          <div className="flex items-center justify-between mb-4 bg-white p-3 sm:p-4 rounded-2xl shadow-sm border border-gray-100 flex-shrink-0">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="p-2 sm:p-2.5 rounded-full bg-primary/10 shadow-inner">
                <Navigation2 className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
              </div>
              <div>
                <h1 className="text-lg sm:text-2xl font-bold text-gray-800 truncate">
                  NextServiceStation.co.uk
                </h1>
                {demoMode && (
                  <div className="flex items-center gap-1 text-xs text-gray-500">
                    <PlayCircle className="w-3 h-3" />
                    <span>Demo Mode</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleReset}
                disabled={loading}
                className="p-2 sm:p-2.5 rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm hover:shadow transition-all duration-200"
                title="Change Location"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 3h18v18H3zM15 9l-6 6m0-6l6 6"/>
                </svg>
              </button>
              <button
                onClick={handleRefresh}
                disabled={loading}
                className="p-2 sm:p-2.5 rounded-full bg-primary/10 text-primary hover:bg-primary/20 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm hover:shadow transition-all duration-200"
                title="Refresh Data"
              >
                <RefreshCcw
                  className={`w-4 h-4 sm:w-5 sm:h-5 ${loading ? "animate-spin" : ""}`}
                />
              </button>
            </div>
          </div>

          {loading && (
            <div className="text-center py-16 bg-white rounded-2xl shadow-sm border border-gray-100 flex-grow">
              <div className="animate-spin rounded-full h-10 w-10 border-2 border-gray-200 border-t-primary mx-auto" />
              <p className="mt-6 text-gray-600 font-medium">
                Finding service stations nearby...
              </p>
            </div>
          )}

          {error && (
            <div className="bg-destructive/10 text-destructive px-5 py-4 rounded-xl border border-destructive/20 shadow-sm mb-4 flex-shrink-0">
              <div className="font-medium">An error occurred</div>
              <div className="text-sm mt-1">{error}</div>
            </div>
          )}

          {!loading && locations && (
            <div className="relative flex-grow overflow-hidden">
              <div className="absolute left-0 top-0 bottom-0 w-8 sm:w-12 flex flex-col items-center">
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
                    className="absolute w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center z-10"
                    style={{
                      top: `${currentPosition}%`,
                      left: "50%",
                      transform: "translate(-50%, -50%)",
                    }}
                  >
                    <div className="w-5 h-5 sm:w-6 sm:h-6 bg-white border-2 border-primary rounded-full flex items-center justify-center shadow-md">
                      <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 bg-primary rounded-full"></div>
                    </div>
                  </div>

                  {nextStation?.map((station, index) => (
                    <div
                      key={station.name}
                      className="absolute w-6 h-6 sm:w-8 sm:h-8 flex items-center justify-center z-10"
                      style={{
                        top: `${(index + 1) * (100 / (nextStation.length + 1))}%`,
                        left: "50%",
                        transform: "translate(-50%, -50%)",
                      }}
                    >
                      <Circle
                        className="w-3 h-3 sm:w-4 sm:h-4 text-gray-400 fill-white"
                        strokeWidth={2}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="relative pl-10 sm:pl-16 space-y-2 sm:space-y-3 h-full overflow-y-auto pb-2 sm:pb-4">
                {nextStation && nextStation.length > 0 ? (
                  nextStation.map((station, index) => (
                    <div
                      key={station.name}
                      className="relative animate-slide-up"
                      style={{ animationDelay: `${index * 0.1}s` }}
                    >
                      <ServiceStationCard
                        station={station}
                        isSelected={selectedStation?.name === station.name}
                        onClick={() => setSelectedStation(station)}
                      />
                    </div>
                  ))
                ) : (
                  <div className="text-center py-6 sm:py-8 bg-white rounded-xl shadow-sm border border-gray-100">
                    <div className="text-gray-500 font-medium">
                      No service stations available
                    </div>
                    <p className="text-gray-400 text-sm mt-2">
                      Try changing your {demoMode ? "options" : "location"} or refreshing
                    </p>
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

      <footer className="bg-gradient-to-r from-gray-800 to-gray-900 text-white text-center py-2 sm:py-3 mt-auto flex-shrink-0">
        <p className="text-xs">
          Made by{" "}
          <a
            href="https://evanmadurai.co.uk"
            className="text-blue-300 hover:text-blue-200 font-medium"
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
