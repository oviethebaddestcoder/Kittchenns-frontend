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
      <DialogContent className="sm:max-w-md w-[95vw] max-h-[90vh] mx-4 sm:mx-auto overflow-y-auto p-4 sm:p-6">
        {/* Header - Mobile Optimized */}
        <DialogHeader className="space-y-3 sm:space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 sm:gap-3">
              {currentView === 'lagos-locations' && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={handleBackToCities}
                  className="p-1 h-8 w-8 sm:h-9 sm:w-9 flex-shrink-0"
                >
                  <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
                </Button>
              )}
              <DialogTitle className="flex items-center gap-2 text-lg sm:text-xl">
                <MapPin className="h-4 w-4 sm:h-5 sm:w-5 text-primary flex-shrink-0" />
                <span className="truncate">{getTitle()}</span>
              </DialogTitle>
            </div>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={onClose}
              className="p-1 h-8 w-8 sm:h-9 sm:w-9 flex-shrink-0"
            >
              <X className="h-4 w-4 sm:h-5 sm:w-5" />
            </Button>
          </div>
          <DialogDescription className="text-sm sm:text-base">
            {getDescription()}
          </DialogDescription>
        </DialogHeader>

        {/* Content - Mobile Optimized */}
        <div className="space-y-4 sm:space-y-6">
          {isLoading ? (
            <div className="flex justify-center py-8 sm:py-12">
              <Loader2 className="h-6 w-6 sm:h-8 sm:w-8 animate-spin" />
            </div>
          ) : (
            <>
              {/* Location List - Mobile Optimized */}
              <div className="space-y-2 sm:space-y-3 max-h-[50vh] sm:max-h-[60vh] overflow-y-auto">
                {getCurrentLocations().map((location) => (
                  <Button
                    key={location.id}
                    variant={selectedLocation === location.slug ? "default" : "outline"}
                    className={`w-full justify-start h-auto min-h-[60px] sm:min-h-[70px] px-3 sm:px-4 py-3 ${
                      !location.clickable 
                        ? "opacity-50 cursor-not-allowed" 
                        : "hover:bg-primary hover:text-primary-foreground"
                    }`}
                    onClick={() => currentView === 'cities' 
                      ? handleCitySelect(location)
                      : handleLagosLocationSelect(location)
                    }
                    disabled={!location.clickable}
                  >
                    <div className="flex items-start w-full gap-2 sm:gap-3">
                      <MapPin className="h-4 w-4 sm:h-5 sm:w-5 text-current mt-0.5 flex-shrink-0" />
                      <div className="flex flex-col items-start flex-1 min-w-0">
                        <span className="text-sm sm:text-base font-medium text-left truncate w-full">
                          {location.name}
                        </span>
                        <span className="text-xs sm:text-sm opacity-70 mt-0.5 text-left line-clamp-2">
                          {location.description}
                        </span>
                      </div>
                      <div className="flex flex-col items-end gap-1 flex-shrink-0 ml-2">
                        {location.coming_soon && (
                          <span className="text-xs text-muted-foreground whitespace-nowrap">
                            Coming Soon
                          </span>
                        )}
                        {location.has_sub_locations && location.clickable && (
                          <span className="text-xs text-muted-foreground whitespace-nowrap">
                            Select Area
                          </span>
                        )}
                      </div>
                    </div>
                  </Button>
                ))}
              </div>

              {/* Action Buttons - Mobile Optimized */}
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 pt-4 sm:pt-6 border-t">
                <Button
                  variant="outline"
                  onClick={handleSkip}
                  className="flex-1 h-11 sm:h-10 text-sm sm:text-base"
                >
                  Skip for now
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={!selectedLocation || isSubmitting}
                  className="flex-1 h-11 sm:h-10 text-sm sm:text-base"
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