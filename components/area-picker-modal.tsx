// components/location-modal.tsx
"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { MapPin, Loader2, X } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface Location {
  id: string
  name: string
  slug: string
  description: string
  is_active: boolean
  clickable: boolean
  coming_soon: boolean
}

interface LocationModalProps {
  isOpen: boolean
  onClose: () => void
  onLocationSelect: (location: string) => void
}

export function LocationModal({ isOpen, onClose, onLocationSelect }: LocationModalProps) {
  const [locations, setLocations] = useState<Location[]>([])
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { addToast } = useToast()

  const getAuthToken = () => {
    return localStorage.getItem('token') || 
           localStorage.getItem('auth_token') ||
           null
  }

  const fetchLocations = async () => {
    try {
      setIsLoading(true)
      
      // Try without authentication first
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/orders/delivery-locations`, {
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      })

      if (!response.ok) {
        // If unauthorized, this might be a public endpoint, use fallback locations
        console.log('Location API returned error, using fallback locations')
        useFallbackLocations()
        return
      }

      const data = await response.json()

      if (data.success && data.data) {
        setLocations(data.data)
      } else {
        // If API returns unsuccessful, use fallback
        useFallbackLocations()
      }
    } catch (error) {
      console.error('Error fetching locations:', error)
      // Use fallback locations on any error
      useFallbackLocations()
    } finally {
      setIsLoading(false)
    }
  }

  const useFallbackLocations = () => {
    // Fallback to default locations
    const fallbackLocations: Location[] = [
      {
        id: 'yaba',
        name: 'Yaba',
        slug: 'yaba',
        description: 'Fresh groceries delivered to Yaba',
        is_active: true,
        clickable: true,
        coming_soon: false
      },
      {
        id: 'ikeja',
        name: 'Ikeja',
        slug: 'ikeja', 
        description: 'Fresh groceries delivered to Ikeja',
        is_active: true,
        clickable: true,
        coming_soon: false
      },
      {
        id: 'surulere',
        name: 'Surulere',
        slug: 'surulere',
        description: 'Fresh groceries delivered to Surulere',
        is_active: true,
        clickable: true,
        coming_soon: false
      },
      {
        id: 'lekki-phase-one',
        name: 'Lekki Phase One',
        slug: 'lekki-phase-one',
        description: 'Fresh groceries delivered to Lekki Phase One',
        is_active: true,
        clickable: true,
        coming_soon: false
      },
      {
        id: 'lekki-phase-two',
        name: 'Lekki Phase Two',
        slug: 'lekki-phase-two',
        description: 'Fresh groceries delivered to Lekki Phase Two',
        is_active: true,
        clickable: true,
        coming_soon: false
      },
      {
        id: 'abuja-coming-soon',
        name: 'Abuja',
        slug: 'abuja-coming-soon',
        description: 'Coming soon to Abuja',
        is_active: false,
        clickable: false,
        coming_soon: true
      }
    ]
    setLocations(fallbackLocations)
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
        onLocationSelect(selectedLocation)
        onClose()
        addToast({
          title: "Location Set!",
          description: `You've selected ${locations.find(loc => loc.slug === selectedLocation)?.name}`,
        })
      } else {
        throw new Error(data.error || "Failed to save location")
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

  useEffect(() => {
    if (isOpen) {
      fetchLocations()
    }
  }, [isOpen])

  const handleLocationSelect = (locationSlug: string) => {
    setSelectedLocation(locationSlug)
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-primary" />
              Select Your Location
            </DialogTitle>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
          <DialogDescription>
            Choose your delivery area to see available products and pricing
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
                {locations.map((location) => (
                  <Button
                    key={location.id}
                    variant={selectedLocation === location.slug ? "default" : "outline"}
                    className={`w-full justify-start ${
                      !location.clickable ? "opacity-50 cursor-not-allowed" : "hover:bg-primary hover:text-primary-foreground"
                    }`}
                    onClick={() => location.clickable && handleLocationSelect(location.slug)}
                    disabled={!location.clickable}
                  >
                    <MapPin className="h-4 w-4 mr-2" />
                    {location.name}
                    {location.coming_soon && (
                      <span className="ml-auto text-xs text-muted-foreground">Coming Soon</span>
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