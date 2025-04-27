"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChevronLeft, ChevronRight, MapPin } from "lucide-react"
import dynamic from "next/dynamic"
import { Switch } from "@/components/ui/switch"

// Dynamically import the Map component to avoid SSR issues with Leaflet
const MapComponent = dynamic(() => import("@/components/map"), {
  ssr: false,
  loading: () => <div className="h-[400px] bg-gray-100 flex items-center justify-center">Loading map...</div>,
})

export default function LocationViewer() {
  const [inputText, setInputText] = useState("")
  const [locations, setLocations] = useState<Array<{ coordinates: [number, number]; name?: string; rating?: "Good" | "Bad" }>>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [error, setError] = useState("")
  const [dualMode, setDualMode] = useState(false)
  const [includesName, setIncludesName] = useState(false)

  // Add rating to a location and advance to next frame
  const rateLocation = (rating: "Good" | "Bad") => {
    setLocations(prevLocations => {
      const newLocations = [...prevLocations]
      if (dualMode) {
        // Rate both locations in the current frame
        const locations = newLocations.slice(currentIndex, currentIndex + 2)
        locations.forEach(loc => {
          if (loc) loc.rating = rating
        })
      } else {
        // Rate single location
        newLocations[currentIndex].rating = rating
      }
      return newLocations
    })

    // Advance to next frame
    if (dualMode) {
      if (currentIndex < locations.length - 2) {
        setCurrentIndex(currentIndex + 2)
      }
    } else {
      if (currentIndex < locations.length - 1) {
        setCurrentIndex(currentIndex + 1)
      }
    }
  }

  // Generate CSV output
  const generateCsvOutput = () => {
    // Create a map to store the latest rating for each location name
    const ratingMap = new Map<string, string>()
    
    // Only store the latest rating for each named location
    locations.forEach(loc => {
      if (loc.name && loc.rating) {
        ratingMap.set(loc.name, loc.rating)
      }
    })
    
    // Convert map to CSV format
    return Array.from(ratingMap.entries())
      .map(([name, rating]) => `${name}, ${rating}`)
      .join('\n')
  }

  const parseLocations = () => {
    try {
      setError("")
      const lines = inputText
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line.length > 0)

      const parsedLocations: Array<{ coordinates: [number, number]; name?: string }> = []

      for (const line of lines) {
        const parts = line.split(",").map(part => part.trim())
        
        if (includesName) {
          if (parts.length < 4) {
            throw new Error(`Invalid line format: ${line}. Expected two coordinate pairs and a name.`)
          }
          
          const lat1 = Number.parseFloat(parts[0])
          const lng1 = Number.parseFloat(parts[1])
          const lat2 = Number.parseFloat(parts[2])
          const lng2 = Number.parseFloat(parts[3])
          const name = parts.slice(4).join(",").trim()

          if ([lat1, lng1, lat2, lng2].some(isNaN)) {
            throw new Error(`Invalid coordinates in line: ${line}`)
          }

          if ([lat1, lat2].some(lat => lat < -90 || lat > 90) || 
              [lng1, lng2].some(lng => lng < -180 || lng > 180)) {
            throw new Error(`Coordinates out of range in line: ${line}`)
          }

          parsedLocations.push(
            { coordinates: [lat1, lng1], name },
            { coordinates: [lat2, lng2], name }
          )
        } else {
          if (dualMode) {
            const coords = line.split(/\s+/)
            if (coords.length !== 2) {
              throw new Error(`Invalid line format: ${line}. Expected two coordinate pairs.`)
            }

            for (const coordPair of coords) {
              const [latStr, lngStr] = coordPair.split(",")
              const lat = Number.parseFloat(latStr)
              const lng = Number.parseFloat(lngStr)

              if (isNaN(lat) || isNaN(lng)) {
                throw new Error(`Invalid coordinates: ${coordPair}`)
              }

              if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
                throw new Error(`Coordinates out of range: ${coordPair}`)
              }

              parsedLocations.push({ coordinates: [lat, lng] })
            }
          } else {
            if (parts.length < 2) {
              throw new Error(`Invalid line format: ${line}. Expected lat,lng pair.`)
            }

            const lat = Number.parseFloat(parts[0])
            const lng = Number.parseFloat(parts[1])

            if (isNaN(lat) || isNaN(lng)) {
              throw new Error(`Invalid coordinates in line: ${line}`)
            }

            if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
              throw new Error(`Coordinates out of range in line: ${line}`)
            }

            parsedLocations.push({ coordinates: [lat, lng] })
          }
        }
      }

      if (parsedLocations.length === 0) {
        throw new Error("No valid coordinates found")
      }

      setLocations(parsedLocations.map(loc => ({ ...loc, rating: undefined })))
      setCurrentIndex(0)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to parse coordinates")
    }
  }

  const goNext = () => {
    if (dualMode) {
      if (currentIndex < locations.length - 2) {
        setCurrentIndex(currentIndex + 2)
      }
    } else {
      if (currentIndex < locations.length - 1) {
        setCurrentIndex(currentIndex + 1)
      }
    }
  }

  const goPrevious = () => {
    if (dualMode) {
      if (currentIndex >= 2) {
        setCurrentIndex(currentIndex - 2)
      }
    } else {
      if (currentIndex > 0) {
        setCurrentIndex(currentIndex - 1)
      }
    }
  }

  const currentLocations = locations.length > 0
    ? dualMode
      ? locations.slice(currentIndex, currentIndex + 2)
      : [locations[currentIndex]]
    : []

  return (
    <div className="container mx-auto py-8 px-4">
      <h1 className="text-3xl font-bold mb-6">Location Viewer</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Input Coordinates</CardTitle>
            <CardDescription>
              {includesName 
                ? "Enter coordinates and name (format: lat1,lng1 lat2,lng2, Name)"
                : "Paste your latitude/longitude coordinates (one pair per line or comma-separated)"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              placeholder={
                includesName
                  ? "Example:\n55.67186,-3.77199 55.5068,-3.6948, Abington\n55.21854,-3.410692 55.21944,-3.40944, Annandale Water"
                  : dualMode
                  ? "Example:\n55.67186,-3.77199 55.5068,-3.6948\n55.21854,-3.410692 55.21944,-3.40944"
                  : "Example:\n40.7128, -74.0060\n51.5074, -0.1278"
              }
              className="min-h-[200px]"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
            />
            <div className="flex flex-col space-y-2 mt-4">
              <div className="flex items-center space-x-2">
                <Switch id="dual-mode" checked={dualMode} onCheckedChange={setDualMode} />
                <label htmlFor="dual-mode" className="text-sm font-medium">
                  Two locations per frame
                </label>
              </div>
              <div className="flex items-center space-x-2">
                <Switch id="includes-name" checked={includesName} onCheckedChange={setIncludesName} />
                <label htmlFor="includes-name" className="text-sm font-medium">
                  Include location names
                </label>
              </div>
            </div>
            {error && <p className="text-red-500 mt-2 text-sm">{error}</p>}
            <Button onClick={parseLocations} className="mt-4">
              Load Locations
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Map View</CardTitle>
            <CardDescription>
              {locations.length > 0
                ? dualMode
                  ? `Showing locations ${currentIndex + 1}-${Math.min(currentIndex + 2, locations.length)} of ${locations.length}`
                  : `Showing location ${currentIndex + 1} of ${locations.length}`
                : "No locations loaded yet"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <MapComponent locations={currentLocations} zoom={13} />

            {locations.length > 0 && (
              <div className="flex flex-col gap-2 mt-4">
                <div className="flex justify-between">
                  <Button variant="outline" onClick={goPrevious} disabled={currentIndex === 0}>
                    <ChevronLeft className="mr-2 h-4 w-4" /> Previous
                  </Button>
                  <Button
                    variant="outline"
                    onClick={goNext}
                    disabled={dualMode ? currentIndex >= locations.length - 2 : currentIndex === locations.length - 1}
                  >
                    Next <ChevronRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>

                <div className="flex flex-col gap-1 mt-2">
                  {currentLocations.map((loc, idx) => (
                    <div key={idx} className="flex items-center">
                      <MapPin className="h-4 w-4 mr-2 text-primary" />
                      <span className="text-sm">
                        {`${loc.coordinates[0].toFixed(6)}, ${loc.coordinates[1].toFixed(6)}`}
                        {loc.name && ` - ${loc.name}`}
                        {loc.rating && ` (${loc.rating})`}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex justify-center gap-4 mt-4">
                  <Button 
                    onClick={() => rateLocation("Good")} 
                    className="bg-green-500 hover:bg-green-600 text-white"
                  >
                    Good
                  </Button>
                  <Button 
                    onClick={() => rateLocation("Bad")} 
                    className="bg-red-500 hover:bg-red-600 text-white"
                  >
                    Bad
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {locations.length > 0 && (
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Ratings Output</CardTitle>
              <CardDescription>CSV format of location names and ratings</CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                value={generateCsvOutput()}
                readOnly
                className="min-h-[200px] font-mono"
              />
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
