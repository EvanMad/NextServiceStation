import React, { useState } from "react";
import { MapPin, AlertCircle } from "lucide-react";
import { Location, LocationError } from "../types/location";
import { getCurrentPosition } from "../utils/location";

interface LocationPromptProps {
  onLocationGranted: (location: Location) => void;
  isOpen: boolean;
}

export const LocationPrompt: React.FC<LocationPromptProps> = ({
  onLocationGranted,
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
        <h2 className="text-xl font-bold mb-2">Share Your Location</h2>
        <p className="text-gray-600 mb-4">
          We need your location to show you nearby service stations along your
          route
        </p>

        {error && (
          <div className="mb-4 p-3 bg-destructive/10 text-destructive rounded-lg flex items-center gap-2">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <p className="text-sm">{error}</p>
          </div>
        )}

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
            "Allow Location Access"
          )}
        </button>
      </div>
    </div>
  );
};
