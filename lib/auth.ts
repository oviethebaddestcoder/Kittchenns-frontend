// Authentication utilities
export interface AuthTokens {
  access_token: string
  refresh_token?: string
}

// Use a more persistent cache key
const CACHE_KEY = '__auth_token_cache__'
const TOKEN_CACHE_DURATION = 1000 // Cache for 1 second

interface TokenCache {
  value: string | null
  timestamp: number
}

// Helper to get cache from sessionStorage (survives HMR)
const getCache = (): TokenCache | null => {
  if (typeof window === 'undefined') return null
  try {
    const cached = sessionStorage.getItem(CACHE_KEY)
    return cached ? JSON.parse(cached) : null
  } catch {
    return null
  }
}

// Helper to set cache
const setCache = (cache: TokenCache) => {
  if (typeof window === 'undefined') return
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(cache))
  } catch {
    // Ignore errors
  }
}

export const auth = {
  // Store auth token
  setToken: (token: string) => {
    if (typeof window !== "undefined") {
      console.log("[v0] Setting token:", {
        tokenLength: token.length,
        tokenPreview: `${token.substring(0, 20)}...`,
      })
      localStorage.setItem("auth_token", token)
      
      // Update cache immediately
      setCache({ value: token, timestamp: Date.now() })
      
      // Verify it was set
      const verified = localStorage.getItem("auth_token")
      console.log("[v0] Token verification after set:", {
        success: verified === token,
        storedLength: verified?.length || 0,
      })
    }
  },

  // Get auth token with caching
  getToken: (): string | null => {
    if (typeof window !== "undefined") {
      const now = Date.now()
      const cache = getCache()
      
      // Return cached token if still valid
      if (cache && now - cache.timestamp < TOKEN_CACHE_DURATION) {
        return cache.value
      }
      
      // Fetch from localStorage and update cache
      const token = localStorage.getItem("auth_token")
      setCache({ value: token, timestamp: now })
      
      // Only log when actually fetching from localStorage
      if (process.env.NODE_ENV === 'development') {
        console.log("[v0] Getting token from localStorage:", {
          hasToken: !!token,
          tokenLength: token?.length || 0,
        })
      }
      return token
    }
    return null
  },

  // Remove auth token
  removeToken: () => {
    if (typeof window !== "undefined") {
      console.log("[v0] Removing token")
      localStorage.removeItem("auth_token")
      // Clear cache
      sessionStorage.removeItem(CACHE_KEY)
    }
  },

  // Check if user is authenticated
  isAuthenticated: (): boolean => {
    return !!auth.getToken()
  },

  // Logout
  logout: () => {
    auth.removeToken()
    if (typeof window !== "undefined") {
      window.location.href = "/login"
    }
  },

  // Force refresh token from localStorage (useful after external changes)
  refreshToken: (): string | null => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("auth_token")
      setCache({ value: token, timestamp: Date.now() })
      return token
    }
    return null
  },
}