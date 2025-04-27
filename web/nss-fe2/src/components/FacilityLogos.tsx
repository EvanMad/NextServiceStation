import React from "react";
import { Facility } from "../types/types";
import burgerKingLogo from "../assets/burger-king-logo.svg";
import kfcLogo from "../assets/kfc-logo.svg";
import starbucksLogo from "../assets/starbucks-logo.svg";
import subwayLogo from "../assets/subway-logo.svg";
import whsmithLogo from "../assets/whsmith-logo.svg";
import mcdonaldsLogo from "../assets/mcdonalds.png";
import costaLogo from "../assets/costa.svg";
import tacobellLogo from "../assets/tacobell.svg";

interface FacilityLogosProps {
  facilities: Facility[];
}

const facilityLogoMap: Record<string, string> = {
  "Burger King": burgerKingLogo,
  KFC: kfcLogo,
  Starbucks: starbucksLogo,
  Subway: subwayLogo,
  WHSmith: whsmithLogo,
  "McDonald's": mcdonaldsLogo,
  "Costa": costaLogo,
  "Taco Bell": tacobellLogo,
};

// Map facility names to their canonical names (for deduplication)
const canonicalNames: Record<string, string> = {
  Starbucks: "Starbucks",
  "Starbucks Drive Thru": "Starbucks",
  "Starbucks on the Go": "Starbucks",
  "Costa Express": "Costa",
  "Costa Coffee": "Costa",
};

export const FacilityLogos: React.FC<FacilityLogosProps> = ({ facilities }) => {
  // Deduplicate facilities by using a Set with canonical names
  const uniqueFacilities = Array.from(
    new Set(
      facilities.map(
        (facility) =>
          canonicalNames[facility.facility_name] || facility.facility_name,
      ),
    ),
  ).map((name) => ({ facility_name: name, facility_type: "" }));

  return (
    <div className="flex flex-wrap gap-1.5 sm:gap-2.5 items-center">
      {uniqueFacilities.map((facility, index) => {
        const logo = facilityLogoMap[facility.facility_name];
        if (!logo) return null;
        return (
          <div
            key={`${facility.facility_name}-${index}`}
            className="bg-gray-50 rounded-full p-1 sm:p-1.5 w-7 h-7 sm:w-9 sm:h-9 flex items-center justify-center shadow-sm hover:shadow transition-all duration-200"
            title={facility.facility_name}
          >
            <img
              src={logo}
              alt={facility.facility_name}
              className="w-6 h-6 sm:w-8 sm:h-8 object-contain opacity-95 hover:opacity-100 transition-opacity"
            />
          </div>
        );
      })}
    </div>
  );
};
