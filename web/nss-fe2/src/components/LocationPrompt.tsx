import React from 'react';
import { MapPin } from 'lucide-react';

interface Location {
  latitude: number;
  longitude: number;
}

interface LocationPromptProps {
  onLocationGranted: (locations: Location[]) => void;
}

export const LocationPrompt: React.FC<LocationPromptProps> = ({ onLocationGranted }) => {
  const getCurrentPosition = (): Promise<Location> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by your browser'));
      }
      navigator.geolocation.getCurrentPosition(
        (position) =>
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          }),
        (err) => reject(err)
      );
    });
  };

  const handleLocationRequest = async () => {
    try {
      // Get first location
      const firstLocation = await getCurrentPosition();
      console.log(`First GPS coordinates: ${firstLocation.latitude}, ${firstLocation.longitude}`);

      // Wait for 1 second
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Get second location
      const secondLocation = await getCurrentPosition();
      console.log(`Second GPS coordinates: ${secondLocation.latitude}, ${secondLocation.longitude}`);

      // Return both locations
      onLocationGranted([firstLocation, secondLocation]);
    } catch (error) {
      console.error('Failed to get location:', error);
      alert('Failed to get your location. Please try again.');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg p-6 max-w-md w-full text-center">
        <MapPin className="w-12 h-12 mx-auto mb-4 text-blue-500" />
        <h2 className="text-xl font-bold mb-2">Share Your Location</h2>
        <p className="text-gray-600 mb-4">
          We need your location to show you nearby service stations along your route
        </p>
        <button
          onClick={handleLocationRequest}
          className="w-full bg-blue-500 text-white py-2 px-4 rounded-lg hover:bg-blue-600 transition-colors"
        >
          Allow Location Access
        </button>
      </div>
    </div>
  );
};
