import { Location } from "../types/location";

export interface Places {
  /** Somewhere with a counter: restaurants, cafés and shops. */
  staffed: string[];
  /** Vending machines and cabinets. A Costa Express is not a Costa. */
  selfServe: string[];
}

const SELF_SERVE = new Set([
  "Costa Express",
  "Starbucks on the Go",
  "M&S Coffee to Go",
  "Krispy Kreme",
  "Rollover",
  "f'real Milkshakes",
  "Tango Ice Blast",
  "Skwishee Iced Drinks",
  "Hershey's Freeze",
  "Reese's Freeze",
]);

const SHORT_NAMES: Record<string, string> = {
  "Costa Coffee": "Costa",
  "M&S Simply Food": "M&S Food",
  "Waitrose & Partners": "Waitrose",
  "Little Waitrose & Partners": "Waitrose",
};

const tidy = (name: string) => {
  const bare = name
    .replace(/\s*\(seasonal opening\)/, "")
    .replace(/ Drive Thru$/, "")
    .trim();
  return SHORT_NAMES[bare] ?? bare;
};

/** Is a label such as "northbound" or "south-westbound" the way we're going? */
const isOurSide = (label: string, from: Location, to: Location) => {
  if (label.startsWith("north")) return to.latitude > from.latitude;
  if (label.startsWith("south")) return to.latitude < from.latitude;
  if (label.startsWith("east")) return to.longitude > from.longitude;
  if (label.startsWith("west")) return to.longitude < from.longitude;
  return true;
};

/**
 * The scraped names include entries for one side of the road only, like
 * "and southbound: LEON, Pret A Manger". Split those up and drop the ones on
 * the other carriageway.
 */
export const parsePlaces = (
  names: string[],
  from: Location,
  to: Location,
): Places => {
  const onOurSide = names.flatMap((name) => {
    const oneSided = name.match(/^(?:and )?([a-z-]+bound): (.*)$/);
    if (!oneSided) return [name];
    const [, label, list] = oneSided;
    return isOurSide(label, from, to) ? list.split(", ") : [];
  });

  const unique = [...new Set(onOurSide.map(tidy))];
  return {
    staffed: unique.filter((name) => !SELF_SERVE.has(name)),
    selfServe: unique.filter((name) => SELF_SERVE.has(name)),
  };
};
