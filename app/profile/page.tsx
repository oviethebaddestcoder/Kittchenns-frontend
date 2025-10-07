"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { DashboardNavbar } from "@/components/dashboard-navbar"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useToast } from "@/hooks/use-toast"
import { 
  User, 
  MapPin, 
  Calendar, 
  Mail, 
  Shield, 
  CheckCircle, 
  ArrowLeft,
  Edit,
  Globe,
  ShieldCheck
} from "lucide-react"

interface UserProfile {
  id: string
  email: string
  first_name: string
  last_name: string
  role: string
  email_verified: boolean
  location: string
  created_at: string
  last_login: string | null
}

interface ApiResponse {
  success: boolean
  data: {
    user: UserProfile
  }
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const { toast } = useToast()
  const router = useRouter()

  const getAuthToken = (): string | null => {
    if (typeof window === 'undefined') return null
    return localStorage.getItem("auth_token")
  }

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true)
        const token = getAuthToken()

        if (!token) {
          // Use window.alert instead of toast to avoid hook issues
          alert("Please log in to view your profile.")
          router.push("/auth/login")
          return
        }

        console.log("🔍 Fetching profile...")
        
        // Try different endpoints - your API might use a different path
        const endpoints = [
          '/api/user/profile',
          '/api/users/me', 
          '/api/auth/profile',
          '/auth/profile'
        ]

        let response = null
        let lastError = null

        // Try each endpoint until one works
        for (const endpoint of endpoints) {
          try {
            const url = `${process.env.NEXT_PUBLIC_API_BASE_URL}${endpoint}`
            console.log(`🔄 Trying endpoint: ${url}`)
            
            response = await fetch(url, {
              method: 'GET',
              headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json",
              },
            })

            console.log(`📡 Response status for ${endpoint}:`, response.status)

            if (response.ok) {
              const contentType = response.headers.get('content-type')
              console.log(`📄 Content-Type: ${contentType}`)
              
              if (contentType && contentType.includes('application/json')) {
                const data: ApiResponse = await response.json()
                console.log("✅ API Response:", data)

                if (data.success && data.data.user) {
                  setProfile(data.data.user)
                  return // Success - exit the loop
                } else {
                  console.warn(`⚠️ Invalid response format from ${endpoint}`)
                }
              } else {
                const text = await response.text()
                console.warn(`⚠️ Non-JSON response from ${endpoint}:`, text.substring(0, 200))
              }
            }
          } catch (error) {
            lastError = error
            console.warn(`❌ Failed for ${endpoint}:`, error)
            continue // Try next endpoint
          }
        }

        // If we get here, all endpoints failed
        throw new Error(lastError || "All endpoints failed")

      } catch (error) {
        console.error("💥 Error fetching profile:", error)
        // Use alert instead of toast to avoid hook issues
        alert("Failed to load profile data. Please check if you're logged in and try again.")
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
  }, [router]) // Removed toast from dependencies

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  // For testing - create mock data
  const mockProfile: UserProfile = {
    id: "036aab83-5790-43ef-94dd-a44b37d0104b",
    email: "ovieanthony85@gmail.com",
    first_name: "John",
    last_name: "Doe",
    role: "customer",
    email_verified: true,
    location: "New York",
    created_at: "2025-10-01T18:35:17.287689",
    last_login: null
  }

  // Uncomment the next line to use mock data for testing
  // useEffect(() => { setProfile(mockProfile); setLoading(false); }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
        <DashboardNavbar selectedLocation="Current Location" cartItemCount={0} onSearch={() => {}} />
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="mb-6">
            <Skeleton className="h-8 w-48 mb-2" />
            <Skeleton className="h-4 w-64" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <Skeleton className="h-6 w-32" />
              </CardHeader>
              <CardContent className="space-y-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-6 w-full" />
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <Skeleton className="h-6 w-32" />
              </CardHeader>
              <CardContent className="space-y-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-6 w-full" />
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
        <DashboardNavbar selectedLocation="Current Location" cartItemCount={0} onSearch={() => {}} />
        <div className="max-w-4xl mx-auto px-4 py-8">
          <Card>
            <CardContent className="text-center py-12">
              <User className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
              <h2 className="text-xl font-semibold mb-2">Profile not available</h2>
              <p className="text-muted-foreground mb-4">
                Unable to load your profile information. This might be because:
              </p>
              <ul className="text-sm text-muted-foreground mb-6 text-left max-w-md mx-auto space-y-1">
                <li>• You're not logged in</li>
                <li>• The profile endpoint is not available</li>
                <li>• There's a network connection issue</li>
              </ul>
              <div className="space-x-3">
                <Button onClick={() => window.location.reload()}>Try Again</Button>
                <Button variant="outline" onClick={() => router.push("/dashboard")}>
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Dashboard
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <DashboardNavbar selectedLocation="Current Location" cartItemCount={0} onSearch={() => {}} />

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header Section */}
        <div className="mb-8">
          <Button 
            variant="ghost" 
            onClick={() => router.push("/dashboard")}
            className="mb-6 hover:bg-white/50"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
          
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">My Profile</h1>
              <p className="text-gray-600">View and manage your account information</p>
            </div>
            <Badge variant="secondary" className="text-sm">
              {profile.role.charAt(0).toUpperCase() + profile.role.slice(1)}
            </Badge>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Personal Information Card */}
          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center space-x-2 text-gray-900">
                <User className="h-5 w-5 text-blue-600" />
                <span>Personal Information</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Name */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-600">Full Name</span>
                </div>
                <div className="p-3 bg-blue-50 rounded-lg border border-blue-100">
                  <p className="text-lg font-semibold text-gray-900">
                    {profile.first_name} {profile.last_name}
                  </p>
                </div>
              </div>

              {/* Email */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-600">Email Address</span>
                  {profile.email_verified ? (
                    <Badge variant="default" className="bg-green-100 text-green-800 hover:bg-green-100">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Verified
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
                      Unverified
                    </Badge>
                  )}
                </div>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg border">
                  <Mail className="h-4 w-4 text-gray-500" />
                  <p className="text-gray-900">{profile.email}</p>
                </div>
              </div>

              {/* Location */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-600">Location</span>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg border">
                  <MapPin className="h-4 w-4 text-gray-500" />
                  <p className="text-gray-900">{profile.location}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Account Information Card */}
          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center space-x-2 text-gray-900">
                <ShieldCheck className="h-5 w-5 text-green-600" />
                <span>Account Information</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* User ID */}
              <div className="space-y-2">
                <span className="text-sm font-medium text-gray-600">User ID</span>
                <div className="p-3 bg-gray-50 rounded-lg border">
                  <p className="text-sm font-mono text-gray-700 break-all">
                    {profile.id}
                  </p>
                </div>
              </div>

              {/* Member Since */}
              <div className="space-y-2">
                <span className="text-sm font-medium text-gray-600">Member Since</span>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg border">
                  <Calendar className="h-4 w-4 text-gray-500" />
                  <p className="text-gray-900">{formatDate(profile.created_at)}</p>
                </div>
              </div>

              {/* Last Login */}
              <div className="space-y-2">
                <span className="text-sm font-medium text-gray-600">Last Login</span>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg border">
                  <Calendar className="h-4 w-4 text-gray-500" />
                  <p className="text-gray-900">
                    {profile.last_login ? formatDate(profile.last_login) : "Never logged in"}
                  </p>
                </div>
              </div>

              {/* Account Status */}
              <div className="space-y-2">
                <span className="text-sm font-medium text-gray-600">Account Status</span>
                <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-100">
                  <span className="text-green-800 font-medium">Active</span>
                  <CheckCircle className="h-5 w-5 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card className="mt-6 bg-white/80 backdrop-blur-sm border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="text-gray-900">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Button variant="outline" className="h-16 flex-col bg-white">
                <Edit className="h-5 w-5 mb-1" />
                <span className="text-sm">Edit Profile</span>
              </Button>
              <Button variant="outline" className="h-16 flex-col bg-white">
                <Shield className="h-5 w-5 mb-1" />
                <span className="text-sm">Security</span>
              </Button>
              <Button variant="outline" className="h-16 flex-col bg-white">
                <Globe className="h-5 w-5 mb-1" />
                <span className="text-sm">Preferences</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}