"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useToast } from "@/hooks/use-toast"
import { ToastContainer } from "@/components/ui/toast"
import { subscriptionApi, type SubscriptionPackage, type UserSubscription } from "@/lib/subscription"
import { 
  Check, 
  Package, 
  Calendar, 
  MapPin, 
  CreditCard, 
  AlertCircle,
  TrendingUp,
  RefreshCw,
  X,
  Sparkles
} from "lucide-react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export default function SubscriptionPage() {
  const [packages, setPackages] = useState<SubscriptionPackage[]>([])
  const [userSubscription, setUserSubscription] = useState<UserSubscription | null>(null)
  const [loading, setLoading] = useState(true)
  const [subscriptionLoading, setSubscriptionLoading] = useState(true)
  const [selectedLocations, setSelectedLocations] = useState<{ [key: string]: string }>({})
  const [processingPayment, setProcessingPayment] = useState<string | null>(null)
  const [availableLocations, setAvailableLocations] = useState<Array<{ value: string; label: string }>>([])
  
  const router = useRouter()
  const { toasts, addToast, removeToast } = useToast()

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    await Promise.all([
      fetchPackages(),
      fetchUserSubscription()
    ])
  }

  const fetchPackages = async () => {
    try {
      setLoading(true)
      const response = await subscriptionApi.getPackages()
      
      if (response.success && response.data) {
        setPackages(response.data)
        
        // Extract unique locations from metadata or packages
        if (response.metadata?.available_locations) {
          setAvailableLocations(response.metadata.available_locations)
        } else {
          // Fallback: extract from package pricing
          const locations = new Set<string>()
          response.data.forEach((pkg: SubscriptionPackage) => {
            pkg.pricing.forEach(p => locations.add(p.location))
          })
          const uniqueLocations = Array.from(locations).map(loc => ({
            value: loc,
            label: formatLocationName(loc)
          }))
          setAvailableLocations(uniqueLocations)
        }
        
        // Set default location for each package
        const defaultLocations: { [key: string]: string } = {}
        response.data.forEach((pkg: SubscriptionPackage) => {
          if (pkg.pricing.length > 0) {
            defaultLocations[pkg.id] = pkg.pricing[0].location
          }
        })
        setSelectedLocations(defaultLocations)
      } else {
        addToast({
          title: "Error",
          description: response.error || "Failed to load packages",
          type: "error"
        })
      }
    } catch (error) {
      console.error("Error fetching packages:", error)
      addToast({
        title: "Error",
        description: "Failed to load subscription packages",
        type: "error"
      })
    } finally {
      setLoading(false)
    }
  }

  const fetchUserSubscription = async () => {
    try {
      setSubscriptionLoading(true)
      const response = await subscriptionApi.getUserSubscription()
      
      if (response.success) {
        setUserSubscription(response.data || null)
      }
    } catch (error) {
      console.error("Error fetching subscription:", error)
    } finally {
      setSubscriptionLoading(false)
    }
  }

  const formatLocationName = (location: string): string => {
    const locationMap: { [key: string]: string } = {
      'yaba': 'Yaba',
      'lekki_1': 'Lekki Phase 1',
      'lekki_2': 'Lekki Phase 2',
      'ikeja': 'Ikeja',
      'surulere': 'Surulere'
    }
    return locationMap[location] || location.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
  }

  const handleLocationChange = (packageId: string, location: string) => {
    setSelectedLocations(prev => ({
      ...prev,
      [packageId]: location
    }))
  }

  const getPackagePrice = (pkg: SubscriptionPackage, location: string): number => {
    const pricing = pkg.pricing.find(p => p.location === location)
    return pricing?.price || pkg.min_price
  }

  const handleInitializePayment = async (packageId: string) => {
    const authToken = localStorage.getItem("auth_token")
    
    if (!authToken) {
      addToast({
        title: "Authentication Required",
        description: "Please log in to subscribe to a package.",
        type: "error",
      })
      router.push("/auth/login")
      return
    }

    const selectedLocation = selectedLocations[packageId]
    
    if (!selectedLocation) {
      addToast({
        title: "Location Required",
        description: "Please select a delivery location.",
        type: "error",
      })
      return
    }

    try {
      setProcessingPayment(packageId)
      
      const response = await subscriptionApi.initializePayment({
        package_id: packageId,
        location: selectedLocation,
        auto_renew: false
      })

      if (response.success && response.data) {
        addToast({
          title: "Redirecting to payment",
          description: "Please complete your payment to activate subscription.",
          type: "success",
        })
        
        // Redirect to Paystack
        window.location.href = response.data.authorization_url
      } else {
        throw new Error(response.error || "Failed to initialize payment")
      }
    } catch (error: any) {
      console.error("Payment initialization error:", error)
      addToast({
        title: "Payment Error",
        description: error?.message || "Failed to initialize payment. Please try again.",
        type: "error",
      })
    } finally {
      setProcessingPayment(null)
    }
  }


  const calculateDaysRemaining = (expiresAt: string): number => {
    const now = new Date()
    const expiry = new Date(expiresAt)
    const diffTime = expiry.getTime() - now.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return Math.max(0, diffDays)
  }

  const getSlotUsagePercentage = (subscription: UserSubscription): number => {
    if (!subscription.packages.slots) return 0
    return Math.round((subscription.slots_used / subscription.packages.slots) * 100)
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Subscription Plans</h1>
          <p className="text-muted-foreground">
            Choose a plan that fits your needs and enjoy hassle-free grocery deliveries
          </p>
        </div>

        {/* Current Subscription Card */}
        {subscriptionLoading ? (
          <Card className="mb-8">
            <CardHeader>
              <Skeleton className="h-6 w-48 mb-2" />
              <Skeleton className="h-4 w-64" />
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Skeleton className="h-24" />
                <Skeleton className="h-24" />
                <Skeleton className="h-24" />
              </div>
            </CardContent>
          </Card>
        ) : userSubscription && userSubscription.status === 'active' ? (
          <Card className="mb-8 border-primary/50 bg-gradient-to-r from-primary/5 to-primary/10">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-primary" />
                    Current Subscription
                  </CardTitle>
                  <CardDescription>You're subscribed to {userSubscription.packages.display_name}</CardDescription>
                </div>
                <Badge variant="default" className="bg-green-600">Active</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Slots Usage */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Package className="h-4 w-4" />
                    <span>Delivery Slots</span>
                  </div>
                  <div className="text-2xl font-bold">
                    {userSubscription.slots_used} / {userSubscription.packages.slots}
                  </div>
                  <div className="w-full bg-secondary rounded-full h-2">
                    <div
                      className="bg-primary h-2 rounded-full transition-all"
                      style={{ width: `${getSlotUsagePercentage(userSubscription)}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {userSubscription.packages.slots - userSubscription.slots_used} slots remaining
                  </p>
                </div>

                {/* Days Remaining */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    <span>Days Remaining</span>
                  </div>
                  <div className="text-2xl font-bold">
                    {calculateDaysRemaining(userSubscription.expires_at)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Expires on {new Date(userSubscription.expires_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </p>
                </div>

                {/* Location */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="h-4 w-4" />
                    <span>Delivery Location</span>
                  </div>
                  <div className="text-2xl font-bold">
                    {formatLocationName(userSubscription.location)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    ₦{userSubscription.price_paid.toLocaleString()} paid
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 flex gap-3">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => router.push("/dashboard")}
                >
                  <Package className="h-4 w-4 mr-2" />
                  Shop Now
                </Button>
            
              </div>
            </CardContent>
          </Card>
        ) : !subscriptionLoading && (
          <Alert className="mb-8">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              You don't have an active subscription. Choose a plan below to get started!
            </AlertDescription>
          </Alert>
        )}

        {/* Packages Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-6 w-32 mb-2" />
                  <Skeleton className="h-4 w-full" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-24 mb-4" />
                  <Skeleton className="h-10 w-full" />
                </CardContent>
              </Card>
            ))
          ) : packages.length > 0 ? (
            packages.map((pkg) => {
              const selectedLocation = selectedLocations[pkg.id] || pkg.pricing[0]?.location
              const price = getPackagePrice(pkg, selectedLocation)
              const isCurrentPlan = userSubscription?.package_id === pkg.id

              return (
                <Card 
                  key={pkg.id} 
                  className={`relative transition-all hover:shadow-lg ${
                    pkg.is_unlimited ? 'border-primary/50 shadow-md' : ''
                  } ${isCurrentPlan ? 'ring-2 ring-primary' : ''}`}
                >
                  {pkg.is_unlimited && (
                    <div className="absolute top-4 right-4">
                      <Badge className="bg-gradient-to-r from-purple-600 to-primary">
                        <Sparkles className="h-3 w-3 mr-1" />
                        Popular
                      </Badge>
                    </div>
                  )}
                  
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span>{pkg.display_name}</span>
                      {isCurrentPlan && (
                        <Badge variant="outline" className="text-xs">Current</Badge>
                      )}
                    </CardTitle>
                    <CardDescription>{pkg.description}</CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    {/* Price */}
                    <div className="text-center py-4">
                      <div className="text-3xl font-bold">₦{price.toLocaleString()}</div>
                      <div className="text-sm text-muted-foreground">per month</div>
                      {pkg.pricing.length > 1 && (
                        <div className="text-xs text-muted-foreground mt-1">
                          Starting from ₦{pkg.min_price.toLocaleString()}
                        </div>
                      )}
                    </div>

                    {/* Key Stats */}
                    {!pkg.is_unlimited && (
                      <div className="grid grid-cols-2 gap-4 py-4 border-y">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-primary">{pkg.slots}</div>
                          <div className="text-xs text-muted-foreground">Delivery Slots</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-primary">{pkg.max_quantity_per_item}</div>
                          <div className="text-xs text-muted-foreground">Max per Item</div>
                        </div>
                      </div>
                    )}

                    {/* Benefits */}
                    <ul className="space-y-2">
                      {pkg.benefits.slice(0, 4).map((benefit, index) => (
                        <li key={index} className="flex items-start gap-2 text-sm">
                          <Check className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                          <span>{benefit}</span>
                        </li>
                      ))}
                    </ul>

                    {/* Location Selector */}
                    {pkg.pricing.length > 1 && (
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Delivery Location</label>
                        <Select
                          value={selectedLocation}
                          onValueChange={(value) => handleLocationChange(pkg.id, value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select location" />
                          </SelectTrigger>
                          <SelectContent>
                            {pkg.pricing.map((pricing) => (
                              <SelectItem key={pricing.location} value={pricing.location}>
                                {pricing.formatted_location} - ₦{pricing.price.toLocaleString()}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </CardContent>

                  <CardFooter>
                    <Button
                      className="w-full"
                      onClick={() => handleInitializePayment(pkg.id)}
                      disabled={processingPayment === pkg.id || isCurrentPlan}
                    >
                      {processingPayment === pkg.id ? (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                          Processing...
                        </>
                      ) : isCurrentPlan ? (
                        "Current Plan"
                      ) : (
                        <>
                          <CreditCard className="h-4 w-4 mr-2" />
                          Subscribe Now
                        </>
                      )}
                    </Button>
                  </CardFooter>
                </Card>
              )
            })
          ) : (
            <div className="col-span-full text-center py-12">
              <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-lg font-medium text-muted-foreground">No subscription packages available</p>
              <p className="text-sm text-muted-foreground mt-2">Please check back later</p>
            </div>
          )}
        </div>

        {/* Benefits Section */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <TrendingUp className="h-6 w-6 text-primary" />
              </div>
              <CardTitle>Save More</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Get better prices with subscription plans and save up to 40% on your grocery shopping.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <Calendar className="h-6 w-6 text-primary" />
              </div>
              <CardTitle>Flexible Scheduling</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Schedule deliveries at your convenience with our flexible weekly delivery windows.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <Package className="h-6 w-6 text-primary" />
              </div>
              <CardTitle>Priority Support</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Get priority customer support and dedicated assistance for all subscription members.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <ToastContainer toasts={toasts} onClose={removeToast} />
    </div>
  )
}