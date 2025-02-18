export interface ServiceStation {
  id: string;
  name: string;
  motorway: string;
  distance: number;
  price_1: number;
  price_2: number;
  // facilities: string[];
  // fuelPrices: {
  //   unleaded: number;
  //   diesel: number;
  //   premium: number;
  // };
  // amenities: string[];
}

export interface Location {
  latitude: number;
  longitude: number;
}

export interface GeolocationPosition {
  coords: {
    latitude: number;
    longitude: number;
  };
}
