// components/location-modal.tsx
"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { MapPin, Loader2, X, ChevronLeft } from "lucide-react"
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

interface LocationModalProps {
  isOpen: boolean
  onClose: () => void
  onLocationSelect: (location: string) => void
}

type ViewState = 'cities' | 'lagos-locations'

export function LocationModal({ isOpen, onClose, onLocationSelect }: LocationModalProps) {
  const [cities, setCities] = useState<Location[]>([])
  const [lagosLocations, setLagosLocations] = useState<Location[]>([])
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [currentView, setCurrentView] = useState<ViewState>('cities')
  const { addToast } = useToast()

  const getAuthToken = () => {
    return localStorage.getItem('token') || 
           localStorage.getItem('auth_token') ||
           null
  }

  const fetchDeliveryLocations = async () => {
    try {
      setIsLoading(true)
      setCurrentView('cities')
      
      const token = getAuthToken()
      const headers: HeadersInit = {
        'Content-Type': 'application/json'
      }

      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/users/delivery-locations`, {
        headers,
        credentials: 'include'
      })

      if (!response.ok) {
        throw new Error('Failed to fetch locations')
      }

      const data = await response.json()

      if (data.success && data.data) {
        setCities(data.data.main_cities || [])
        setLagosLocations(data.data.lagos_locations || [])
      } else {
        useFallbackLocations()
      }
    } catch (error) {
      console.error('Error fetching delivery locations:', error)
      useFallbackLocations()
    } finally {
      setIsLoading(false)
    }
  }

  const fetchLagosLocations = async () => {
    try {
      setIsLoading(true)
      
      const token = getAuthToken()
      const headers: HeadersInit = {
        'Content-Type': 'application/json'
      }

      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/users/lagos-locations`, {
        headers,
        credentials: 'include'
      })

      if (!response.ok) {
        throw new Error('Failed to fetch Lagos locations')
      }

      const data = await response.json()

      if (data.success && data.data) {
        setLagosLocations(data.data)
      } else {
        useFallbackLagosLocations()
      }
    } catch (error) {
      console.error('Error fetching Lagos locations:', error)
      useFallbackLagosLocations()
    } finally {
      setIsLoading(false)
    }
  }

  const useFallbackLocations = () => {
    const fallbackCities: Location[] = [
      {
        id: 'lagos',
        name: 'Lagos',
        slug: 'lagos',
        description: 'Fresh groceries delivered across Lagos',
        is_active: true,
        clickable: true,
        coming_soon: false,
        has_sub_locations: true,
        type: 'city'
      },
      {
        id: 'abuja',
        name: 'Abuja',
        slug: 'abuja',
        description: 'Coming soon to Abuja',
        is_active: false,
        clickable: false,
        coming_soon: true,
        has_sub_locations: false,
        type: 'city'
      }
    ]
    
    const fallbackLagosLocations: Location[] = [
      {
        id: 'yaba',
        name: 'Yaba',
        slug: 'yaba',
        description: 'Fresh groceries delivered to Yaba',
        is_active: true,
        clickable: true,
        coming_soon: false,
        has_sub_locations: false,
        type: 'sublocation',
        parent_city: 'lagos'
      },
      {
        id: 'ikeja',
        name: 'Ikeja',
        slug: 'ikeja', 
        description: 'Fresh groceries delivered to Ikeja',
        is_active: true,
        clickable: true,
        coming_soon: false,
        has_sub_locations: false,
        type: 'sublocation',
        parent_city: 'lagos'
      },
      {
        id: 'surulere',
        name: 'Surulere',
        slug: 'surulere',
        description: 'Fresh groceries delivered to Surulere',
        is_active: true,
        clickable: true,
        coming_soon: false,
        has_sub_locations: false,
        type: 'sublocation',
        parent_city: 'lagos'
      },
      {
        id: 'lekki-phase-one',
        name: 'Lekki Phase One',
        slug: 'lekki-phase-one',
        description: 'Fresh groceries delivered to Lekki Phase One',
        is_active: true,
        clickable: true,
        coming_soon: false,
        has_sub_locations: false,
        type: 'sublocation',
        parent_city: 'lagos'
      },
      {
        id: 'lekki-phase-two',
        name: 'Lekki Phase Two',
        slug: 'lekki-phase-two',
        description: 'Fresh groceries delivered to Lekki Phase Two',
        is_active: true,
        clickable: true,
        coming_soon: false,
        has_sub_locations: false,
        type: 'sublocation',
        parent_city: 'lagos'
      }
    ]
    
    setCities(fallbackCities)
    setLagosLocations(fallbackLagosLocations)
  }

  const useFallbackLagosLocations = () => {
    const fallbackLagosLocations: Location[] = [
      {
        id: 'yaba',
        name: 'Yaba',
        slug: 'yaba',
        description: 'Fresh groceries delivered to Yaba',
        is_active: true,
        clickable: true,
        coming_soon: false,
        has_sub_locations: false,
        type: 'sublocation',
        parent_city: 'lagos'
      },
      {
        id: 'ikeja',
        name: 'Ikeja',
        slug: 'ikeja', 
        description: 'Fresh groceries delivered to Ikeja',
        is_active: true,
        clickable: true,
        coming_soon: false,
        has_sub_locations: false,
        type: 'sublocation',
        parent_city: 'lagos'
      },
      {
        id: 'surulere',
        name: 'Surulere',
        slug: 'surulere',
        description: 'Fresh groceries delivered to Surulere',
        is_active: true,
        clickable: true,
        coming_soon: false,
        has_sub_locations: false,
        type: 'sublocation',
        parent_city: 'lagos'
      },
      {
        id: 'lekki-phase-one',
        name: 'Lekki Phase One',
        slug: 'lekki-phase-one',
        description: 'Fresh groceries delivered to Lekki Phase One',
        is_active: true,
        clickable: true,
        coming_soon: false,
        has_sub_locations: false,
        type: 'sublocation',
        parent_city: 'lagos'
      },
      {
        id: 'lekki-phase-two',
        name: 'Lekki Phase Two',
        slug: 'lekki-phase-two',
        description: 'Fresh groceries delivered to Lekki Phase Two',
        is_active: true,
        clickable: true,
        coming_soon: false,
        has_sub_locations: false,
        type: 'sublocation',
        parent_city: 'lagos'
      }
    ]
    setLagosLocations(fallbackLagosLocations)
  }

  const handleSubmit = async () => {
    if (!selectedLocation) return

    try {
      setIsSubmitting(true)
      const token = getAuthToken()
      
      if (!token) {
        addToast({
          title: "Authentication Required",
          description: "Please log in to set your location.",
          variant: "destructive",
        })
        return
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/users/location`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ location: selectedLocation })
      })

      const data = await response.json()

      if (data.success) {
        const selectedLocationName = currentView === 'cities' 
          ? cities.find(loc => loc.slug === selectedLocation)?.name
          : lagosLocations.find(loc => loc.slug === selectedLocation)?.name
        
        onLocationSelect(selectedLocation)
        onClose()
        addToast({
          title: "Location Set!",
          description: `You've selected ${selectedLocationName}`,
        })
      } else {
        throw new Error(data.message || "Failed to save location")
      }
    } catch (error) {
      addToast({
        title: "Error",
        description: "Failed to save location",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSkip = async () => {
    try {
      const token = getAuthToken()
      if (token) {
        await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/users/location/skip`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        })
      }
      onClose()
    } catch (error) {
      console.error('Error skipping location:', error)
      onClose() // Close anyway
    }
  }

  const handleCitySelect = (city: Location) => {
    if (!city.clickable) return

    if (city.slug === 'lagos' && city.has_sub_locations) {
      // Show Lagos sub-locations
      setCurrentView('lagos-locations')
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

  useEffect(() => {
    if (isOpen) {
      fetchDeliveryLocations()
      setSelectedLocation(null)
      setCurrentView('cities')
    }
  }, [isOpen])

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

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {currentView === 'lagos-locations' && (
                <Button variant="ghost" size="sm" onClick={handleBackToCities} className="p-0 h-6 w-6">
                  <ChevronLeft className="h-4 w-4" />
                </Button>
              )}
              <DialogTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-primary" />
                {getTitle()}
              </DialogTitle>
            </div>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
          <DialogDescription>
            {getDescription()}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : (
            <>
              <div className="space-y-2">
                {getCurrentLocations().map((location) => (
                  <Button
                    key={location.id}
                    variant={selectedLocation === location.slug ? "default" : "outline"}
                    className={`w-full justify-start ${
                      !location.clickable ? "opacity-50 cursor-not-allowed" : "hover:bg-primary hover:text-primary-foreground"
                    }`}
                    onClick={() => currentView === 'cities' 
                      ? handleCitySelect(location)
                      : handleLagosLocationSelect(location)
                    }
                    disabled={!location.clickable}
                  >
                    <MapPin className="h-4 w-4 mr-2" />
                    <div className="flex flex-col items-start">
                      <span>{location.name}</span>
                      <span className="text-xs opacity-70 mt-0.5">
                        {location.description}
                      </span>
                    </div>
                    {location.coming_soon && (
                      <span className="ml-auto text-xs text-muted-foreground">Coming Soon</span>
                    )}
                    {location.has_sub_locations && location.clickable && (
                      <span className="ml-auto text-xs text-muted-foreground">Select Area</span>
                    )}
                  </Button>
                ))}
              </div>

              <div className="flex gap-2 pt-4">
                <Button
                  variant="outline"
                  onClick={handleSkip}
                  className="flex-1"
                >
                  Skip for now
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={!selectedLocation || isSubmitting}
                  className="flex-1"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Continue"
                  )}
                </Button>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}