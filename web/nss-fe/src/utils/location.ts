import { Location } from "../types/location";

const errorMessages: Record<number, string> = {
  1: "Location access is blocked. Allow it for this site in your browser settings, then try again.",
  2: "Your device can't work out where it is. Try again with a clearer view of the sky.",
  3: "Finding your location took too long. Try again.",
};

// Metres. GPS wanders by several even when you're still, so over a short distance the direction
// is mostly noise. Beyond this, going further doesn't make it more reliable.
const ENOUGH_MOVEMENT = 50;
// Metres. The first fix is often a rough guess from phone masts, and would look like a big move
// once the real one arrives.
const ROUGH = 50;

// How long to watch for, from the first fix. Crawling traffic covers 50m in about 20 seconds.
const STILL_AFTER = 10_000;
const GIVE_UP_AFTER = 25_000;

const metresBetween = (a: Location, b: Location) => {
  const perDegree = 111_200;
  const shrink = Math.cos((a.latitude * Math.PI) / 180);
  return Math.hypot(
    (a.latitude - b.latitude) * perDegree,
    (a.longitude - b.longitude) * perDegree * shrink,
  );
};

/** Two places you've been, far enough apart for the API to tell which way you're heading. */
export const getLocationPair = (): Promise<[Location, Location]> =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("This browser can't share your location."));
      return;
    }

    let first: GeolocationCoordinates | null = null;
    let moved = 0;
    let timers: ReturnType<typeof setTimeout>[] = [];

    const stop = () => {
      navigator.geolocation.clearWatch(watch);
      timers.forEach(clearTimeout);
    };
    const fail = (message: string) => {
      stop();
      reject(new Error(message));
    };
    const giveUp = () =>
      fail(
        first
          ? "You don't seem to be moving. Try again once you're driving along the motorway, so we can tell which way you're heading."
          : errorMessages[2],
      );

    const watch = navigator.geolocation.watchPosition(
      ({ coords }) => {
        if (timers.length === 0) {
          timers = [
            setTimeout(
              () => moved < ENOUGH_MOVEMENT / 5 && giveUp(),
              STILL_AFTER,
            ),
            setTimeout(giveUp, GIVE_UP_AFTER),
          ];
        }
        if (coords.accuracy > ROUGH) return;
        first ??= coords;

        moved = metresBetween(first, coords);
        if (moved < Math.max(ENOUGH_MOVEMENT, first.accuracy + coords.accuracy))
          return;
        stop();
        resolve([
          { latitude: first.latitude, longitude: first.longitude },
          { latitude: coords.latitude, longitude: coords.longitude },
        ]);
      },
      ({ code }) => {
        // Losing signal for a moment is fine once we've started. Being refused isn't.
        if (timers.length > 0 && code !== 1) return;
        fail(errorMessages[code] ?? errorMessages[2]);
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 },
    );
  });
