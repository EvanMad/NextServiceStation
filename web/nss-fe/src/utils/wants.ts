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

const list = new Intl.ListFormat("en-GB");

/** The headline, and a line on what to drive past to get there. */
export const answer = (stations: Station[], want: Want, target: number) => {
  const { name, miles, ...station } = stations[target];
  const distance = formatMiles(miles);
  const fuel = fuelKey(want);

  const headline = fuel
    ? `The cheapest ${fuel} is ${station[fuel]}p at ${name}, in ${distance}.`
    : want
      ? `The next ${want} is at ${name}, in ${distance}.`
      : `${name} is next, in ${distance}.`;

  const priced = fuel ? stations.filter((s) => s[fuel]).length : 0;
  const caveat =
    fuel && priced < stations.length
      ? ` We only have prices for ${priced} of the ${stations.length} services ahead.`
      : "";

  if (target === 0) {
    return { headline, detail: want ? `It's the next one.${caveat}` : "" };
  }
  const skipped = list.format(stations.slice(0, target).map((s) => s.name));
  return { headline, detail: `Drive past ${skipped}.${caveat}` };
};
