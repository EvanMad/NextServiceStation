import { Location } from "../types/location";

export interface Motorway {
  name: string;
  /** The town nearest the end we start from. */
  from: string;
  /** Two points a moment apart, just after joining, as if from GPS. */
  start: [Location, Location];
}

const at = (latitude: number, longitude: number): Location => ({
  latitude,
  longitude,
});

/**
 * Every motorway with services, starting from its lowest junction number. The
 * points come from OpenStreetMap, clear of any other motorway so the API picks
 * the right one.
 */
export const MOTORWAYS: Motorway[] = [
  {
    name: "M1",
    from: "London",
    start: [at(51.57211, -0.22855), at(51.57328, -0.22963)],
  },
  {
    name: "M2",
    from: "Rochester",
    start: [at(51.40003, 0.43003), at(51.39939, 0.43194)],
  },
  {
    name: "M3",
    from: "Sunbury",
    start: [at(51.42114, -0.41502), at(51.42052, -0.41694)],
  },
  {
    name: "M4",
    from: "London",
    start: [at(51.48937, -0.27704), at(51.48932, -0.2792)],
  },
  {
    name: "M5",
    from: "West Bromwich",
    start: [at(52.54983, -1.96943), at(52.54854, -1.97007)],
  },
  {
    name: "M6",
    from: "Rugby",
    start: [at(52.40087, -1.16622), at(52.40161, -1.16806)],
  },
  {
    name: "M6 Toll",
    from: "Coleshill",
    start: [at(52.4792, -1.69619), at(52.4802, -1.69766)],
  },
  {
    name: "M8",
    from: "Edinburgh",
    start: [at(55.91953, -3.32441), at(55.91925, -3.32585)],
  },
  {
    name: "M9",
    from: "Edinburgh",
    start: [at(55.93442, -3.40045), at(55.93501, -3.40261)],
  },
  {
    name: "M11",
    from: "London",
    start: [at(51.58272, 0.0398), at(51.58399, 0.04049)],
  },
  {
    name: "M18",
    from: "Rotherham",
    start: [at(53.3993, -1.26647), at(53.40005, -1.26575)],
  },
  {
    name: "M20",
    from: "Swanley",
    start: [at(51.38961, 0.18273), at(51.38905, 0.1847)],
  },
  {
    name: "M23",
    from: "Hooley",
    start: [at(51.28354, -0.15514), at(51.2822, -0.15544)],
  },
  // A loop, so this only goes as far as straight-line distances make sense.
  {
    name: "M25",
    from: "Dartford",
    start: [at(51.43097, 0.23934), at(51.42947, 0.23884)],
  },
  {
    name: "M27",
    from: "Cadnam",
    start: [at(50.91727, -1.59414), at(50.91782, -1.59219)],
  },
  {
    name: "M40",
    from: "Uxbridge",
    start: [at(51.56035, -0.48572), at(51.56108, -0.48754)],
  },
  {
    name: "M42",
    from: "Bromsgrove",
    start: [at(52.35469, -2.0621), at(52.35535, -2.06018)],
  },
  {
    name: "M48",
    from: "Bristol",
    start: [at(51.57681, -2.5874), at(51.57789, -2.58871)],
  },
  {
    name: "M54",
    from: "Wolverhampton",
    start: [at(52.63474, -2.05615), at(52.635, -2.05833)],
  },
  {
    name: "M56",
    from: "Manchester",
    start: [at(53.39792, -2.24237), at(53.39742, -2.24447)],
  },
  {
    name: "M61",
    from: "Manchester",
    start: [at(53.52621, -2.36298), at(53.5269, -2.36493)],
  },
  {
    name: "M62",
    from: "Liverpool",
    start: [at(53.40611, -2.89669), at(53.4065, -2.89452)],
  },
  {
    name: "M65",
    from: "Preston",
    start: [at(53.719, -2.67462), at(53.71892, -2.67235)],
  },
  {
    name: "M74",
    from: "Glasgow",
    start: [at(55.85068, -4.26749), at(55.85, -4.26541)],
  },
  {
    name: "M80",
    from: "Glasgow",
    start: [at(55.87367, -4.19864), at(55.87474, -4.19718)],
  },
  {
    name: "M90",
    from: "South Queensferry",
    start: [at(55.95833, -3.41653), at(55.95967, -3.41666)],
  },
  {
    name: "A1(M)",
    from: "South Mimms",
    start: [at(51.6803, -0.23358), at(51.68162, -0.23402)],
  },
  {
    name: "A74(M)",
    from: "Abington",
    start: [at(55.49784, -3.69452), at(55.4967, -3.69324)],
  },
];
