import { Location } from "../types/location";

const errorMessages: Record<number, string> = {
  1: "Location access is blocked. Allow it for this site in your browser settings, then try again.",
  2: "Your device can't work out where it is. Try again with a clearer view of the sky.",
  3: "Finding your location took too long. Try again.",
};

const getCurrentPosition = (): Promise<Location> =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("This browser can't share your location."));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        resolve({ latitude: coords.latitude, longitude: coords.longitude }),
      ({ code }) => reject(new Error(errorMessages[code] ?? errorMessages[2])),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  });

/** Two fixes a moment apart, so the API can tell which way you're heading. */
export const getLocationPair = async (
  delay = 500,
): Promise<[Location, Location]> => {
  const first = await getCurrentPosition();
  await new Promise((resolve) => setTimeout(resolve, delay));
  return [first, await getCurrentPosition()];
};
