import React from "react";
import { ServiceStation } from "../types/types";
import { Fuel } from "lucide-react";
import { FacilityLogos } from "./FacilityLogos";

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
      <div className="flex justify-between items-start">
        <div>
          <h3 className="text-xl font-bold">{station.name}</h3>
          <p className="text-gray-500">{station.motorway}</p>
          <p className="text-gray-600">
            Distance: {station.distance.toFixed(0)} miles
          </p>

          <div className="flex items-center gap-4 text-sm mt-2">
            <div className="flex items-center gap-1">
              <Fuel className="w-4 h-4 text-green-500" />
              <span>{station.price_1}p</span>
            </div>
            <div className="flex items-center gap-1">
              <Fuel className="w-4 h-4 text-green-500" />
              <span>{station.price_2}p</span>
            </div>
          </div>
        </div>
        
        <div className="mt-1">
          <FacilityLogos facilities={station.facilities || []} />
        </div>
      </div>
    </div>
  );
};
