"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { MapPin, Loader2, AlertCircle, ChevronLeft } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface Location {
  id: string
  name: string
  slug: string
  description: string
  is_active: boolean
  clickable: boolean
  coming_soon: boolean
  has_sub_locations?: boolean
  type?: 'city' | 'sublocation'
  parent_city?: string
}

interface ApiResponse {
  success: boolean
  data?: {
    main_cities?: Location[]
    lagos_locations?: Location[]
  }
  error?: string
  message?: string
}

type ViewState = 'cities' | 'lagos-locations'

export default function SelectLocationPage() {
  const [cities, setCities] = useState<Location[]>([])
  const [lagosLocations, setLagosLocations] = useState<Location[]>([])
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [currentView, setCurrentView] = useState<ViewState>('cities')
  const router = useRouter()
  const { toast } = useToast()

  const fetchDeliveryLocations = async () => {
    try {
      setIsLoading(true)
      setError(null)
      setCurrentView('cities')

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/users/delivery-locations`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true'
        }
      })

      const data: ApiResponse = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.error || data.message || "Delivery Locations coming soon")
      }

      // Set cities and lagos locations from the response
      setCities(data.data?.main_cities || [])
      setLagosLocations(data.data?.lagos_locations || [])
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to load locations"
      setError(errorMessage)
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const fetchLagosLocations = async () => {
    try {
      setIsLoading(true)

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/users/lagos-locations`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true'
        }
      })

      const data: ApiResponse = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.error || data.message || "Failed to load Lagos locations")
      }

      setLagosLocations(data.data || [])
      setCurrentView('lagos-locations')
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to load Lagos locations"
      setError(errorMessage)
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchDeliveryLocations()
  }, [])

  const handleCitySelect = (city: Location) => {
    if (!city.clickable) return

    if (city.slug === 'lagos' && city.has_sub_locations) {
      // Show Lagos sub-locations
      fetchLagosLocations()
      setSelectedLocation(null)
    } else {
      // For other cities (when available) or direct selection
      setSelectedLocation(city.slug)
    }
  }

  const handleLagosLocationSelect = (location: Location) => {
    if (location.clickable) {
      setSelectedLocation(location.slug)
    }
  }

  const handleBackToCities = () => {
    setCurrentView('cities')
    setSelectedLocation(null)
  }

  const handleSubmit = async () => {
    if (!selectedLocation) return

    try {
      setIsSubmitting(true)

      const selectedLocationData = getCurrentLocations().find((loc) => loc.slug === selectedLocation)

      // Send location to backend
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/users/location`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true'
        },
        body: JSON.stringify({
          location: selectedLocation
        })
      })

      const data: ApiResponse = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.error || data.message || "Failed to save location")
      }

      toast({
        title: "Location Selected",
        description: `You've selected ${selectedLocationData?.name}. Redirecting to marketplace...`,
      })

      // Small delay for user feedback
      await new Promise((resolve) => setTimeout(resolve, 1000))

      // Redirect to dashboard/marketplace
      router.push("/dashboard")
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to save location selection"
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const getCurrentLocations = () => {
    return currentView === 'cities' ? cities : lagosLocations
  }

  const getTitle = () => {
    return currentView === 'cities' ? 'Select Your City' : 'Select Lagos Area'
  }

  const getDescription = () => {
    return currentView === 'cities' 
      ? 'Choose your city to see available delivery areas'
      : 'Choose your specific area in Lagos for delivery'
  }

  const LoadingSkeleton = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {[...Array(5)].map((_, i) => (
        <Card key={i} className="animate-pulse">
          <CardHeader>
            <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
            <div className="h-3 bg-muted rounded w-full"></div>
          </CardHeader>
          <CardContent>
            <div className="h-10 bg-muted rounded"></div>
          </CardContent>
        </Card>
      ))}
    </div>
  )

  const ErrorState = () => (
    <div className="text-center py-12">
      <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
      <h3 className="text-lg font-semibold mb-2">Failed to Load Locations</h3>
      <p className="text-muted-foreground mb-4">{error}</p>
      <Button onClick={fetchDeliveryLocations} variant="outline">
        <Loader2 className="h-4 w-4 mr-2" />
        Try Again
      </Button>
    </div>
  )

  const LocationCard = ({ location, onClick, isSelected }: { 
    location: Location; 
    onClick: () => void; 
    isSelected: boolean 
  }) => (
    <Card
      className={`cursor-pointer transition-all duration-200 hover:shadow-md ${
        isSelected
          ? "ring-2 ring-primary border-primary bg-primary/5"
          : location.clickable 
            ? "hover:border-primary/50"
            : "opacity-60 cursor-not-allowed"
      }`}
      onClick={location.clickable ? onClick : undefined}
    >
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="h-5 w-5 text-primary" />
          {location.name}
        </CardTitle>
        {location.description && (
          <CardDescription>{location.description}</CardDescription>
        )}
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          <Button
            variant={isSelected ? "default" : "outline"}
            className="w-full"
            onClick={(e) => {
              e.stopPropagation()
              if (location.clickable) onClick()
            }}
            disabled={!location.clickable}
          >
            {isSelected ? "Selected" : 
             location.coming_soon ? "Coming Soon" :
             location.has_sub_locations ? "Select Area" : "Select"}
          </Button>
          {location.has_sub_locations && location.clickable && (
            <ChevronLeft className="h-4 w-4 ml-2 text-muted-foreground rotate-180" />
          )}
        </div>
      </CardContent>
    </Card>
  )

  return (
    <div className="min-h-screen bg-background">
      {/* Header Section */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center">
            <div className="flex items-center justify-center mb-4">
              {currentView === 'lagos-locations' && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={handleBackToCities}
                  className="mr-2"
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  Back to Cities
                </Button>
              )}
              <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl">{getTitle()}</h1>
            </div>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              {getDescription()}
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {isLoading && <LoadingSkeleton />}

        {error && !isLoading && <ErrorState />}

        {!isLoading && !error && getCurrentLocations().length > 0 && (
          <>
            {/* Location Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {getCurrentLocations().map((location) => (
                <LocationCard
                  key={location.id}
                  location={location}
                  onClick={() => currentView === 'cities' 
                    ? handleCitySelect(location)
                    : handleLagosLocationSelect(location)
                  }
                  isSelected={selectedLocation === location.slug}
                />
              ))}
            </div>

            {/* Continue Button */}
            {selectedLocation && (
              <div className="text-center">
                <Button size="lg" onClick={handleSubmit} disabled={isSubmitting} className="min-w-[200px]">
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    "Continue to Marketplace"
                  )}
                </Button>
              </div>
            )}
          </>
        )}

        {!isLoading && !error && getCurrentLocations().length === 0 && (
          <div className="text-center py-12">
            <MapPin className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Locations Available</h3>
            <p className="text-muted-foreground">We're currently not serving any locations. Please check back later.</p>
          </div>
        )}
      </div>
    </div>
  )
}