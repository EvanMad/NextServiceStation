import React from "react";
import { ServiceStation } from "../types/types";
import {
  Fuel,
  Coffee,
  ShoppingBag,
  BatteryCharging,
  Hotel,
} from "lucide-react";

interface StationDetailsProps {
  station: ServiceStation;
  onClose: () => void;
}

export const StationDetails: React.FC<StationDetailsProps> = ({ station }) => {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">{station.name}</h2>
        {/* <p className="text-gray-600">{station.distance} miles ahead</p> */}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="font-semibold mb-2">Fuel Prices</h3>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span>Unleaded</span>
              <span>£{station.fuelPrices.unleaded}</span>
            </div>
            <div className="flex justify-between">
              <span>Diesel</span>
              <span>£{station.fuelPrices.diesel}</span>
            </div>
            <div className="flex justify-between">
              <span>Premium</span>
              <span>£{station.fuelPrices.premium}</span>
            </div>
          </div>
        </div> */}
        {/* 
        <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="font-semibold mb-2">Facilities</h3>
          <div className="flex flex-wrap gap-2">
            {station.facilities.map((facility) => (
              <span
                key={facility}
                className="inline-flex items-center gap-1 text-sm bg-white px-2 py-1 rounded"
              >
                {facility === 'Restaurant' && <Coffee className="w-4 h-4" />}
                {facility === 'Shop' && <ShoppingBag className="w-4 h-4" />}
                {facility === 'EV Charging' && <BatteryCharging className="w-4 h-4" />}
                {facility === 'Hotel' && <Hotel className="w-4 h-4" />}
                {facility}
              </span>
            ))}
          </div>
        </div> */}
      </div>

      {/* <div className="bg-gray-50 p-4 rounded-lg">
        <h3 className="font-semibold mb-2">Amenities</h3>
        <div className="flex flex-wrap gap-2">
          {station.amenities.map((amenity) => (
            <span
              key={amenity}
              className="bg-white px-3 py-1 rounded-full text-sm"
            >
              {amenity}
            </span>
          ))}
        </div>
      </div> */}
    </div>
  );
};
