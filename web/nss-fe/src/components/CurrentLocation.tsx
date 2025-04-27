import React from "react";
import { Navigation2 } from "lucide-react";

interface CurrentLocationProps {
  position: number; // 0-100 percentage
}

export const CurrentLocation: React.FC<CurrentLocationProps> = ({
  position,
}) => {
  return (
    <div className="absolute left-4 z-10" style={{ top: `${position}%` }}>
      <div className="relative -left-[10px]">
        {/* Apply transform to rotate the icon upside down */}
        <Navigation2
          className="w-5 h-5 text-blue-600"
          style={{ transform: "rotate(180deg)" }}
        />
      </div>
    </div>
  );
};
