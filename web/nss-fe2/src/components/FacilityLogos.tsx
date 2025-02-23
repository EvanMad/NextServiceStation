import React from 'react';
import { Facility } from '../types/types';
import burgerKingLogo from '../assets/burger-king-logo.svg';
import kfcLogo from '../assets/kfc-logo.svg';
import starbucksLogo from '../assets/starbucks-logo.svg';
import subwayLogo from '../assets/subway-logo.svg';
import whsmithLogo from '../assets/whsmith-logo.svg';

interface FacilityLogosProps {
  facilities: Facility[];
}

const facilityLogoMap: Record<string, string> = {
  'Burger King': burgerKingLogo,
  'KFC': kfcLogo,
  'Starbucks': starbucksLogo,
  'Starbucks Drive Thru': starbucksLogo,
  'Starbucks on the': starbucksLogo,
  'Subway': subwayLogo,
  'WHSmith': whsmithLogo,
};

// Map facility names to their canonical names (for deduplication)
const canonicalNames: Record<string, string> = {
  'Starbucks': 'Starbucks',
  'Starbucks Drive Thru': 'Starbucks',
  'Starbucks on the': 'Starbucks',
};

export const FacilityLogos: React.FC<FacilityLogosProps> = ({ facilities }) => {
  // Deduplicate facilities by using a Set with canonical names
  const uniqueFacilities = Array.from(
    new Set(
      facilities.map(facility => 
        canonicalNames[facility.facility_name] || facility.facility_name
      )
    )
  ).map(name => ({ facility_name: name, facility_type: '' }));

  return (
    <div className="flex flex-wrap gap-3 items-center">
      {uniqueFacilities.map((facility, index) => {
        const logo = facilityLogoMap[facility.facility_name];
        if (!logo) return null;
        return (
          <img
            key={`${facility.facility_name}-${index}`}
            src={logo}
            alt={facility.facility_name}
            className="w-8 h-8 object-contain opacity-90 hover:opacity-100 transition-opacity"
            title={facility.facility_name}
          />
        );
      })}
    </div>
  );
};
