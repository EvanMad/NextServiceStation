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

/** Tidies up the scraped names and sorts them into the two kinds. */
export const parsePlaces = (names: string[]): Places => {
  const unique = [...new Set(names.map(tidy))];
  return {
    staffed: unique.filter((name) => !SELF_SERVE.has(name)),
    selfServe: unique.filter((name) => SELF_SERVE.has(name)),
  };
};
