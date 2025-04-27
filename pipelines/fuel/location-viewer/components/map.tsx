"use client"

import { useEffect, useRef } from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

// Add this code to fix the marker icon issue
const icon = L.icon({
  iconUrl: "/images/leaflet/marker-icon.png",
  iconRetinaUrl: "/images/leaflet/marker-icon-2x.png",
  shadowUrl: "/images/leaflet/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  tooltipAnchor: [16, -28],
  shadowSize: [41, 41]
});

L.Marker.prototype.options.icon = icon;

interface MapComponentProps {
  locations: Array<{
    coordinates: [number, number]
    name?: string
  }>
  zoom?: number
}

export default function MapComponent({ locations, zoom = 13 }: MapComponentProps) {
  const mapRef = useRef<L.Map | null>(null)
  const markersRef = useRef<L.Marker[]>([])
  const mapContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Initialize map if it doesn't exist
    if (!mapRef.current && mapContainerRef.current) {
      mapRef.current = L.map(mapContainerRef.current).setView(
        locations.length > 0 ? locations[0].coordinates : [51.505, -0.09],
        zoom,
      )

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(mapRef.current)
    }

    // Update map when locations change
    if (mapRef.current && locations.length > 0) {
      // Remove existing markers
      markersRef.current.forEach((marker) => marker.remove())
      markersRef.current = []

      // Add new markers
      locations.forEach((location) => {
        const marker = L.marker(location.coordinates)
        if (location.name) {
          marker.bindPopup(location.name)
        }
        marker.addTo(mapRef.current!)
        markersRef.current.push(marker)
      })

      // If there are multiple locations, fit bounds to include all
      if (locations.length > 1) {
        const bounds = L.latLngBounds(locations.map(loc => loc.coordinates))
        mapRef.current.fitBounds(bounds, {
          padding: [50, 50],
          maxZoom: zoom,
        })
      } else {
        // For a single location, just center on it
        mapRef.current.setView(locations[0].coordinates, zoom)
      }
    }

    // Cleanup on unmount
    return () => {
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
    }
  }, [locations, zoom])

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      if (mapRef.current) {
        mapRef.current.invalidateSize()
      }
    }

    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  return <div ref={mapContainerRef} className="h-[400px] w-full rounded-md" />
}
