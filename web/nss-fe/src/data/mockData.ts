import { ServiceStation } from "../types/types";

export const mockServiceStations: ServiceStation[] = [
  {
    id: "1",
    name: "Riverside Services",
    distance: 12,
    facilities: ["Restaurant", "Shop", "Toilets", "EV Charging"],
    fuelPrices: {
      unleaded: 1.45,
      diesel: 1.55,
      premium: 1.65,
    },
    amenities: ["Costa Coffee", "McDonalds", "WHSmith"],
  },
  {
    id: "2",
    name: "Hillview Stop",
    distance: 25,
    facilities: ["Shop", "Toilets"],
    fuelPrices: {
      unleaded: 1.43,
      diesel: 1.53,
      premium: 1.63,
    },
    amenities: ["Subway", "Mini Market"],
  },
  {
    id: "3",
    name: "Valley Services",
    distance: 45,
    facilities: ["Restaurant", "Shop", "Toilets", "Hotel"],
    fuelPrices: {
      unleaded: 1.47,
      diesel: 1.57,
      premium: 1.67,
    },
    amenities: ["Starbucks", "Burger King", "Travelodge"],
  },
  {
    id: "4",
    name: "Oakwood Junction",
    distance: 62,
    facilities: ["Restaurant", "Shop", "Toilets", "EV Charging", "Hotel"],
    fuelPrices: {
      unleaded: 1.44,
      diesel: 1.54,
      premium: 1.64,
    },
    amenities: ["Costa Coffee", "KFC", "Premier Inn", "M&S Simply Food"],
  },
  {
    id: "5",
    name: "Meadowbrook Services",
    distance: 78,
    facilities: ["Restaurant", "Shop", "Toilets"],
    fuelPrices: {
      unleaded: 1.46,
      diesel: 1.56,
      premium: 1.66,
    },
    amenities: ["Greggs", "WHSmith", "Game Zone"],
  },
  {
    id: "6",
    name: "Pine Ridge Stop",
    distance: 95,
    facilities: ["Shop", "Toilets", "EV Charging"],
    fuelPrices: {
      unleaded: 1.42,
      diesel: 1.52,
      premium: 1.62,
    },
    amenities: ["Subway", "Mini Market", "Phone Charging"],
  },
  {
    id: "7",
    name: "Lakeview Services",
    distance: 120,
    facilities: ["Restaurant", "Shop", "Toilets", "Hotel", "EV Charging"],
    fuelPrices: {
      unleaded: 1.48,
      diesel: 1.58,
      premium: 1.68,
    },
    amenities: ["Starbucks", "Pizza Hut", "Travelodge", "WHSmith"],
  },
  {
    id: "8",
    name: "Sunset Valley",
    distance: 145,
    facilities: ["Restaurant", "Shop", "Toilets"],
    fuelPrices: {
      unleaded: 1.41,
      diesel: 1.51,
      premium: 1.61,
    },
    amenities: ["McDonalds", "BP Shop", "ATM"],
  },
];
