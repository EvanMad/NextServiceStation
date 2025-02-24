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
    <div className="space-y-4 sm:space-y-6">
      <div className="border-b border-gray-100 pb-3 sm:pb-4">
        <h2 className="text-xl sm:text-2xl font-bold text-gray-800">{station.name}</h2>
        <p className="text-gray-500 text-xs sm:text-sm mt-1">{station.motorway}</p>
        <div className="inline-flex items-center gap-1 mt-2 text-xs sm:text-sm text-gray-600 bg-gray-50 px-2 sm:px-3 py-1 sm:py-1.5 rounded-full">
          <span className="font-medium">{station.distance.toFixed(0)}</span> miles ahead
        </div>
      </div>

      <div>
        <h3 className="font-semibold text-gray-700 text-sm sm:text-base mb-2 sm:mb-3">Fuel Prices</h3>
        <div className="grid grid-cols-2 gap-2 sm:gap-3">
          <div className="bg-green-50 p-2 sm:p-3 rounded-xl shadow-sm">
            <div className="text-xs sm:text-sm text-green-700 font-medium mb-0.5 sm:mb-1">Unleaded</div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Fuel className="w-4 h-4 sm:w-5 sm:h-5 text-green-600" />
              <span className="text-lg sm:text-xl font-bold text-green-700">{station.price_1}p</span>
            </div>
          </div>
          <div className="bg-blue-50 p-2 sm:p-3 rounded-xl shadow-sm">
            <div className="text-xs sm:text-sm text-blue-700 font-medium mb-0.5 sm:mb-1">Diesel</div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Fuel className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
              <span className="text-lg sm:text-xl font-bold text-blue-700">{station.price_2}p</span>
            </div>
          </div>
        </div>
      </div>

      {station.facilities && station.facilities.length > 0 && (
        <div>
          <h3 className="font-semibold text-gray-700 text-sm sm:text-base mb-2 sm:mb-3">Facilities</h3>
          <div className="bg-gray-50 p-2.5 sm:p-4 rounded-xl">
            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              {station.facilities.map((facility, index) => (
                <span
                  key={`${facility.facility_name}-${index}`}
                  className="inline-flex items-center gap-1 sm:gap-1.5 text-xs sm:text-sm bg-white px-2 sm:px-3 py-1 sm:py-1.5 rounded-full shadow-sm"
                >
                  {facility.facility_type === 'food' && <Coffee className="w-3 h-3 sm:w-4 sm:h-4 text-orange-500" />}
                  {facility.facility_type === 'shop' && <ShoppingBag className="w-3 h-3 sm:w-4 sm:h-4 text-blue-500" />}
                  {facility.facility_type === 'charging' && <BatteryCharging className="w-3 h-3 sm:w-4 sm:h-4 text-green-500" />}
                  {facility.facility_type === 'hotel' && <Hotel className="w-3 h-3 sm:w-4 sm:h-4 text-purple-500" />}
                  {facility.facility_name}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
