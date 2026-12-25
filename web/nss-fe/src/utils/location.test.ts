import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { getLocationPair } from "./location";

const START = { latitude: 53.6, longitude: -1.5 };
const METRE = 1 / 111_200;

let onFix: PositionCallback;
let onError: PositionErrorCallback;
const clearWatch = vi.fn();

/** A fix this many metres south of the start. */
const fix = (metres: number, accuracy = 5) =>
  onFix({
    coords: {
      latitude: START.latitude - metres * METRE,
      longitude: START.longitude,
      accuracy,
    },
  } as GeolocationPosition);

const failWith = (code: number) =>
  onError({ code } as GeolocationPositionError);

beforeEach(() => {
  vi.useFakeTimers();
  clearWatch.mockClear();
  vi.stubGlobal("navigator", {
    geolocation: {
      clearWatch,
      watchPosition: (
        success: PositionCallback,
        error: PositionErrorCallback,
      ) => {
        onFix = success;
        onError = error;
        return 7;
      },
    },
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("waits until you've moved far enough to know which way", async () => {
  const pair = getLocationPair();
  let done = false;
  pair.then(() => (done = true));

  for (const metres of [0, 15, 30, 45]) fix(metres);
  await Promise.resolve();
  expect(done).toBe(false);

  fix(60);
  const [first, second] = await pair;
  expect(first).toEqual(START);
  expect(second.latitude).toBeLessThan(first.latitude);
  expect(clearWatch).toHaveBeenCalledWith(7);
});

test("doesn't mistake a rough first fix for movement", async () => {
  const pair = getLocationPair();
  fix(-800, 1500);
  fix(0);
  fix(55);
  expect((await pair)[0]).toEqual(START);
});

test("wants more distance when the fixes are less accurate", async () => {
  const pair = getLocationPair();
  fix(0, 45);
  fix(70, 45);
  fix(100, 45);
  const [first, second] = await pair;
  expect((first.latitude - second.latitude) / METRE).toBeCloseTo(100);
});

test("says so when you're not moving", async () => {
  const pair = getLocationPair();
  const result = expect(pair).rejects.toThrow("don't seem to be moving");
  fix(0);
  fix(6);
  fix(3);
  vi.advanceTimersByTime(10_000);
  await result;
  expect(clearWatch).toHaveBeenCalled();
});

test("keeps going in slow traffic, and through a tunnel", async () => {
  const pair = getLocationPair();
  fix(0);
  vi.advanceTimersByTime(9_000);
  fix(20);
  failWith(3);
  vi.advanceTimersByTime(13_000);
  fix(52);
  await expect(pair).resolves.toHaveLength(2);
});

test("explains when it never gets a good fix", async () => {
  const pair = getLocationPair();
  const result = expect(pair).rejects.toThrow("can't work out where it is");
  fix(0, 2000);
  vi.advanceTimersByTime(25_000);
  await result;
});

test("explains when location is blocked", async () => {
  const pair = getLocationPair();
  failWith(1);
  await expect(pair).rejects.toThrow("Location access is blocked");
});
