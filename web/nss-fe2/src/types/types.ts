export interface ServiceStation {
  id: string;
  name: string;
  motorway: string;
  distance: number;
  price_1: number;
  price_2: number;
  latitude: number;
  longitude: number;
  facilities: Facility[];
  // fuelPrices: {
  //   unleaded: number;
  //   diesel: number;
  //   premium: number;
  // };
  // amenities: string[];
}

export interface Facility {
  facility_type: string;
  facility_name: string;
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

export interface MotorwayInfo {
  name: string;
  directions: string[];
}

export interface ManualSelectionMode {
  motorway: string;
  direction: string;
}
