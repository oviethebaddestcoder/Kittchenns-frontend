"use client"

import { useEffect, useState } from "react"
import { useRouter, usePathname } from "next/navigation"
import { auth } from "@/lib/auth"

interface ProtectedRouteProps {
  children: React.ReactNode
  requiredRole?: "admin" | "user"
}

// Routes that don't require authentication
const PUBLIC_ROUTES = [
  '/auth/login',
  '/auth/signup',
  '/auth/forgot-password',
  '/auth/verify',
  '/auth/reset-password',
]

// Special handling for home route - only if you want it public
const isHomePublic = true // Set to false if home requires auth

export function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [isChecking, setIsChecking] = useState(true)

  useEffect(() => {
    // Reset checking state when pathname changes
    setIsChecking(true)
    setIsAuthorized(false)

    const checkAuth = () => {
      console.log('[ProtectedRoute] Checking pathname:', pathname)

      // Check if current route is public
      const isPublicRoute = PUBLIC_ROUTES.some(route => pathname?.startsWith(route)) || 
                           (isHomePublic && pathname === '/')

      console.log('[ProtectedRoute] Check:', { 
        pathname, 
        isPublicRoute,
        publicRoutes: PUBLIC_ROUTES
      })

      // If on a public route, allow access immediately
      if (isPublicRoute) {
        console.log('[ProtectedRoute] Public route, allowing access')
        setIsAuthorized(true)
        setIsChecking(false)
        return
      }

      // For protected routes, check token
      const token = auth.getToken()

      // No token found - redirect to login
      if (!token) {
        console.log("[ProtectedRoute] No token found, redirecting to login")
        setIsChecking(false)
        setIsAuthorized(false)
        router.replace("/auth/login")
        return
      }

      // Token exists - allow access
      console.log("[ProtectedRoute] Token found, granting access")
      setIsAuthorized(true)
      setIsChecking(false)
    }

    checkAuth()
  }, [pathname, router, requiredRole]) // Re-run whenever pathname changes!

  // Show loading state while checking authentication
  if (isChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  // Only render children if authorized
  return isAuthorized ? <>{children}</> : null
}