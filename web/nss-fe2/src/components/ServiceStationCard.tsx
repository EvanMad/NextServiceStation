import React from "react";
import { ServiceStation } from "../types/types";
import { Fuel, Coffee, ShoppingBag } from "lucide-react";

interface ServiceStationCardProps {
  station: ServiceStation;
  isSelected?: boolean;
  onClick?: () => void;
}

export const ServiceStationCard: React.FC<ServiceStationCardProps> = ({
  station,
  isSelected,
  onClick,
}) => {
  return (
    <div
      onClick={onClick}
      className={`p-4 bg-white rounded-lg shadow-md ${isSelected ? "border-2 border-blue-500" : ""}`}
    >
      <h3 className="text-xl font-bold">{station.name}</h3>
      <p className="text-gray-500">{station.motorway}</p>
      <p className="text-gray-600">
        Distance: {station.distance.toFixed(0)} miles
      </p>

      <div className="flex items-center gap-4 text-sm">
        <div className="flex items-center gap-1">
          <Fuel className="w-4 h-4 text-green-500" />
          <span>{station.price_1}p</span>
        </div>
        <div className="flex items-center gap-1">
          <Fuel className="w-4 h-4 text-green-500" />
          <span>{station.price_2}p</span>
        </div>
        {/* {station.facilities.includes('Restaurant') && (
          <Coffee className="w-4 h-4 text-orange-500" />
        )}
        {station.facilities.includes('Shop') && (
          <ShoppingBag className="w-4 h-4 text-blue-500" />
        )} */}
      </div>
    </div>
  );
};
