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
      className={`p-2 sm:p-5 bg-white rounded-xl shadow-md transition-all duration-200 hover:shadow-lg cursor-pointer ${
        isSelected ? "ring-2 ring-primary border border-primary/20" : "border border-gray-100"
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-1 sm:gap-0">
        <div>
          <h3 className="text-sm sm:text-xl font-bold text-gray-800 truncate">{station.name}</h3>
          <p className="text-gray-500 text-xs sm:text-sm">{station.motorway}</p>
          <div className="flex items-center gap-1 mt-0.5 sm:mt-1.5 text-xs sm:text-sm text-gray-600 bg-gray-50 w-fit px-2 py-0.5 sm:py-1 rounded-full">
            <span className="font-medium">{station.distance.toFixed(0)}</span> miles ahead
          </div>

          <div className="flex items-center gap-2 sm:gap-4 text-xs sm:text-sm mt-1.5 sm:mt-3">
            <div className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-0.5 sm:py-1 rounded-full ${
              station.price_1 ? 'bg-green-50' : 'bg-gray-100'
            }">
              <Fuel className={`w-3 h-3 sm:w-4 sm:h-4 ${station.price_1 ? 'text-green-600' : 'text-gray-400'}`} />
              <span className={`font-medium ${station.price_1 ? 'text-green-700' : 'text-gray-500'}`}>
                {station.price_1 ? `${station.price_1}p` : 'No data'}
              </span>
            </div>
            <div className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-0.5 sm:py-1 rounded-full ${
              station.price_2 ? 'bg-blue-50' : 'bg-gray-100'
            }">
              <Fuel className={`w-3 h-3 sm:w-4 sm:h-4 ${station.price_2 ? 'text-blue-600' : 'text-gray-400'}`} />
              <span className={`font-medium ${station.price_2 ? 'text-blue-700' : 'text-gray-500'}`}>
                {station.price_2 ? `${station.price_2}p` : 'No data'}
              </span>
            </div>
          </div>
        </div>

        <div className="sm:mt-1">
          <FacilityLogos facilities={station.facilities || []} />
        </div>
      </div>
    </div>
  );
};