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
      className={`p-5 bg-white rounded-xl shadow-md transition-all duration-200 hover:shadow-lg cursor-pointer ${
        isSelected ? "ring-2 ring-primary border border-primary/20" : "border border-gray-100"
      }`}
    >
      <div className="flex justify-between items-start">
        <div>
          <h3 className="text-xl font-bold text-gray-800">{station.name}</h3>
          <p className="text-gray-500 text-sm">{station.motorway}</p>
          <div className="flex items-center gap-1 mt-1.5 text-sm text-gray-600 bg-gray-50 w-fit px-2 py-1 rounded-full">
            <span className="font-medium">{station.distance.toFixed(0)}</span> miles ahead
          </div>

          <div className="flex items-center gap-4 text-sm mt-3">
            <div className="flex items-center gap-1.5 bg-green-50 px-3 py-1 rounded-full">
              <Fuel className="w-4 h-4 text-green-600" />
              <span className="font-medium text-green-700">{station.price_1}p</span>
            </div>
            <div className="flex items-center gap-1.5 bg-blue-50 px-3 py-1 rounded-full">
              <Fuel className="w-4 h-4 text-blue-600" />
              <span className="font-medium text-blue-700">{station.price_2}p</span>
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
