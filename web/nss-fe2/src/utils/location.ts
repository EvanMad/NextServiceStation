import { Location, LocationError } from "../types/location";

export const getCurrentPosition = (): Promise<Location> => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject({
        message: "Geolocation is not supported by your browser",
        code: -1,
      } as LocationError);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (error) => {
        let message = "Failed to get location";
        switch (error.code) {
          case error.PERMISSION_DENIED:
            message = "Location permission denied";
            break;
          case error.POSITION_UNAVAILABLE:
            message = "Location information unavailable";
            break;
          case error.TIMEOUT:
            message = "Location request timed out";
            break;
          case 0:
            message = "Location request timed out"; // Added for Safari error handling
            break;
        }
        reject({ message, code: error.code } as LocationError);
      },
      {
        enableHighAccuracy: true,
        timeout: 30000, // Increased from 10000 to 30000
        maximumAge: 0,
      },
    );
  });
};

export const getLocationPair = async (
  delay: number = 500,
): Promise<[Location, Location]> => {
  try {
    const firstLocation = await getCurrentPosition();
    await new Promise((resolve) => setTimeout(resolve, delay));
    const secondLocation = await getCurrentPosition();
    return [firstLocation, secondLocation];
  } catch (error) {
    throw error;
  }
};
