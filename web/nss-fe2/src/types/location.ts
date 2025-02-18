export interface Location {
  latitude: number;
  longitude: number;
}

export interface LocationPair {
  first: Location;
  second: Location;
}

export interface LocationError {
  message: string;
  code?: number;
}
