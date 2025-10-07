// contexts/location-context.tsx
"use client"

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'

interface Location {
  slug: string
  name: string
}

interface LocationContextType {
  userLocation: Location | null
  isLoading: boolean
  showLocationModal: boolean
  setUserLocation: (location: Location | null) => void
  setShowLocationModal: (show: boolean) => void
  checkUserLocation: () => Promise<void>
}

const LocationContext = createContext<LocationContextType | undefined>(undefined)

export function LocationProvider({ children }: { children: ReactNode }) {
  const [userLocation, setUserLocation] = useState<Location | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [showLocationModal, setShowLocationModal] = useState(false)

  const getAuthToken = () => {
    // Try multiple possible token storage keys
    return localStorage.getItem('token') || 
           localStorage.getItem('auth_token') ||
           localStorage.getItem('access_token') ||
           null
  }

  const checkUserLocation = async () => {
    try {
      setIsLoading(true)
      const token = getAuthToken()
      
      if (!token) {
        console.log('No token found, user might not be logged in')
        setUserLocation(null)
        setShowLocationModal(true) // Show modal to set location
        setIsLoading(false)
        return
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/users/location`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        credentials: 'include' // Add this for cookies if needed
      })

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          // Token is invalid, clear it and show location modal
          localStorage.removeItem('token')
          localStorage.removeItem('auth_token')
          setUserLocation(null)
          setShowLocationModal(true)
          return
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()

      if (data.success) {
        if (data.data?.location && data.data.location !== 'skipped-location-selection') {
          setUserLocation({
            slug: data.data.location,
            name: data.data.formatted?.name || 
                  data.data.location.split('-').map((word: string) => 
                    word.charAt(0).toUpperCase() + word.slice(1)
                  ).join(' ')
          })
          setShowLocationModal(false)
        } else if (data.data?.location === 'skipped-location-selection') {
          setUserLocation(null)
          setShowLocationModal(false)
        } else {
          setUserLocation(null)
          setShowLocationModal(true)
        }
      } else {
        setUserLocation(null)
        setShowLocationModal(true)
      }
    } catch (error) {
      console.error('Error checking user location:', error)
      setUserLocation(null)
      setShowLocationModal(true) // Show modal on error so user can set location
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    checkUserLocation()
  }, [])

  const value: LocationContextType = {
    userLocation,
    isLoading,
    showLocationModal,
    setUserLocation,
    setShowLocationModal,
    checkUserLocation
  }

  return (
    <LocationContext.Provider value={value}>
      {children}
    </LocationContext.Provider>
  )
}

export function useLocation() {
  const context = useContext(LocationContext)
  if (context === undefined) {
    throw new Error('useLocation must be used within a LocationProvider')
  }
  return context
}