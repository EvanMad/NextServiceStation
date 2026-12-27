import { Station } from "../api";

/** What you're stopping for: a brand, the cheapest fuel, or null for anything. */
export type Want = string | null;

export const PETROL = "Cheapest petrol";
export const DIESEL = "Cheapest diesel";

const BRANDS = [
  "Costa",
  "Starbucks",
  "Greggs",
  "McDonald's",
  "Burger King",
  "KFC",
  "Pret A Manger",
  "Subway",
  "LEON",
  "Nando's",
  "PizzaExpress",
  "Taco Bell",
  "M&S Food",
  "Waitrose",
];

const fuelKey = (want: Want) =>
  want === PETROL ? "petrol" : want === DIESEL ? "diesel" : null;

/** Only offer what's actually on the road ahead. */
export const availableWants = (stations: Station[]): string[] => [
  ...BRANDS.filter((brand) => stations.some((s) => s.staffed.includes(brand))),
  ...[PETROL, DIESEL].filter((want) => stations.some((s) => s[fuelKey(want)!])),
];

/** Indexes of the stations that fit, nearest first. */
export const matchStations = (stations: Station[], want: Want): number[] => {
  const all = stations.map((_, index) => index);
  if (want === null) return all;

  const fuel = fuelKey(want);
  if (!fuel) return all.filter((i) => stations[i].staffed.includes(want));

  const lowest = Math.min(...stations.map((s) => s[fuel] ?? Infinity));
  return all.filter((i) => stations[i][fuel] === lowest);
};

export const formatMiles = (miles: number) => {
  const rounded = Math.round(miles);
  if (rounded < 1) return "under a mile";
  return rounded === 1 ? "1 mile" : `${rounded} miles`;
};

/** Where to stop for it. */
export const answer = (station: Station, want: Want) => {
  const place = `${station.name}, in ${formatMiles(station.miles)}`;
  const fuel = fuelKey(want);
  return fuel ? `${station[fuel]}p at ${place}` : place;
};
