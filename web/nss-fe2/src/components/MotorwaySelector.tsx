import React, { useEffect, useState } from "react";
import { MotorwayInfo } from "../types/types";

interface MotorwaySelectorProps {
  onSelectMotorway: (motorway: string, direction: string) => Promise<void>;
  isLoading: boolean;
}

export const MotorwaySelector: React.FC<MotorwaySelectorProps> = ({
  onSelectMotorway,
  isLoading,
}) => {
  const [motorways, setMotorways] = useState<MotorwayInfo[]>([]);
  const [selectedMotorway, setSelectedMotorway] = useState<string>("");
  const [selectedDirection, setSelectedDirection] = useState<string>("");
  const [directions, setDirections] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchMotorways = async () => {
      setLoading(true);
      setError(null);
      
      try {
        const API_URL = import.meta.env.VITE_API_URL;
        const response = await fetch(`${API_URL}/motorways`);
        
        if (!response.ok) {
          throw new Error("Failed to fetch motorways");
        }
        
        const data = await response.json();
        setMotorways(data.motorways);
        
        if (data.motorways.length > 0) {
          setSelectedMotorway(data.motorways[0].name);
          setDirections(data.motorways[0].directions);
          setSelectedDirection(data.motorways[0].directions[0]);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "An error occurred");
      } finally {
        setLoading(false);
      }
    };
    
    fetchMotorways();
  }, []);

  const handleMotorwayChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const motorwayName = e.target.value;
    setSelectedMotorway(motorwayName);
    
    // Find the selected motorway object
    const motorway = motorways.find(m => m.name === motorwayName);
    if (motorway) {
      setDirections(motorway.directions);
      setSelectedDirection(motorway.directions[0]); // Default to first direction
    } else {
      setDirections([]);
      setSelectedDirection("");
    }
  };

  const handleDirectionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedDirection(e.target.value);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedMotorway || !selectedDirection) {
      setError("Please select both a motorway and direction");
      return;
    }
    
    try {
      await onSelectMotorway(selectedMotorway, selectedDirection);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to get service stations");
    }
  };

  return (
    <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 mb-4 flex-shrink-0">
      <h2 className="text-md font-semibold text-gray-800 mb-3">Select Motorway</h2>
      
      {error && (
        <div className="mb-3 p-2 bg-destructive/10 text-destructive rounded-lg text-sm">
          {error}
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label htmlFor="motorway" className="block text-sm font-medium text-gray-700 mb-1">
            Motorway
          </label>
          <select
            id="motorway"
            value={selectedMotorway}
            onChange={handleMotorwayChange}
            className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary/50 focus:border-primary"
            disabled={loading || isLoading || motorways.length === 0}
          >
            {motorways.map((motorway) => (
              <option key={motorway.name} value={motorway.name}>
                {motorway.name}
              </option>
            ))}
          </select>
        </div>
        
        <div>
          <label htmlFor="direction" className="block text-sm font-medium text-gray-700 mb-1">
            Direction
          </label>
          <select
            id="direction"
            value={selectedDirection}
            onChange={handleDirectionChange}
            className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary/50 focus:border-primary"
            disabled={loading || isLoading || directions.length === 0}
          >
            {directions.map((direction) => (
              <option key={direction} value={direction}>
                {direction}
              </option>
            ))}
          </select>
        </div>
        
        <button
          type="submit"
          disabled={loading || isLoading || !selectedMotorway || !selectedDirection}
          className="w-full bg-primary text-primary-foreground py-2 px-4 rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
        >
          {isLoading ? (
            <span className="flex items-center justify-center gap-2">
              <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
              Loading...
            </span>
          ) : (
            "Show Service Stations"
          )}
        </button>
      </form>
    </div>
  );
};