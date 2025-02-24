import React, { useState } from "react";
import { MapPin, AlertCircle, Map } from "lucide-react";
import { Location, LocationError } from "../types/location";
import { getCurrentPosition } from "../utils/location";

interface LocationPromptProps {
  onLocationGranted: (location: Location) => void;
  onManualSelect: () => void;
  isOpen: boolean;
}

export const LocationPrompt: React.FC<LocationPromptProps> = ({
  onLocationGranted,
  onManualSelect,
  isOpen,
}) => {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLocationRequest = async () => {
    setLoading(true);
    setError(null);

    try {
      const location = await getCurrentPosition();
      onLocationGranted(location);
    } catch (err) {
      const error = err as LocationError;
      setError(
        error.message || "Failed to get your location. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full text-center">
        <MapPin className="w-12 h-12 mx-auto mb-4 text-primary" />
        <h2 className="text-xl font-bold mb-2">Next Service Station Finder</h2>
        <p className="text-gray-600 mb-4">
          Find service stations along your motorway journey
        </p>

        {error && (
          <div className="mb-4 p-3 bg-destructive/10 text-destructive rounded-lg flex items-center gap-2">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <p className="text-sm">{error}</p>
          </div>
        )}

        <div className="space-y-3">
          <button
            onClick={handleLocationRequest}
            disabled={loading}
            className="w-full bg-primary text-primary-foreground py-3 px-4 rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                Getting Location...
              </span>
            ) : (
              "Use Current Location"
            )}
          </button>
          
          <div className="relative flex items-center">
            <div className="flex-grow border-t border-gray-300"></div>
            <span className="flex-shrink mx-4 text-gray-400 text-sm">or</span>
            <div className="flex-grow border-t border-gray-300"></div>
          </div>
          
          <button
            onClick={onManualSelect}
            disabled={loading}
            className="w-full border-2 border-primary text-primary py-3 px-4 rounded-lg hover:bg-primary/5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium flex items-center justify-center gap-2"
          >
            <Map className="w-4 h-4" />
            Select Motorway Manually
          </button>
        </div>
      </div>
    </div>
  );
};
