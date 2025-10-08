"use client"

import { useState, useEffect, useCallback, useMemo } from "react"
import { useRouter } from "next/navigation"
import { DashboardNavbar } from "@/components/dashboard-navbar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Switch } from "@/components/ui/switch"
import { useToast } from "@/hooks/use-toast"
import { Package, CreditCard, MapPin, Home, Clock, Gift, Sparkles, AlertCircle, TrendingDown, Phone, ChevronDown } from "lucide-react"
import { ToastContainer } from "@/components/ui/toast"
import { ordersApi } from "@/lib/orders"

interface CartItem {
  id: string
  product_id: string
  product_name: string
  pen_size_id: string
  pen_size_name: string
  quantity: number
  unit_price: number
  grinding_fee: number
  needs_grinding: boolean
  subtotal: number
  is_heavy: boolean
}

interface DeliveryLocation {
  id: string
  name: string
  slug: string
  subscription_price: number
  delivery_fee_heavy: number
  delivery_fee_light: number
  is_active: boolean
  delivery_points_count: number
}

interface DeliveryPoint {
  id: string
  name: string
  address: string
  location: string
  contact_phone?: string
  contact_name?: string
  landmark?: string
  operating_hours?: string
}

interface PackagingOption {
  id: string
  name: string
  description: string
  fee: number
  active: boolean
}

interface OrderTotals {
  subtotal: number
  grinding_fee: number
  packaging_fee: number
  logistics_fee: number
  discount_amount: number
  vat_amount: number
  grand_total: number
  uses_subscription: boolean
  has_subscription: boolean
  available_slots: number
  slots_to_use: number
  subscription_id: string | null
  subscription_savings: number
}

export default function CheckoutPage() {
  const [cart, setCart] = useState<CartItem[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  
  // Location & Delivery
  const [deliveryLocations, setDeliveryLocations] = useState<DeliveryLocation[]>([])
  const [selectedLocation, setSelectedLocation] = useState("")
  const [allDeliveryPoints, setAllDeliveryPoints] = useState<DeliveryPoint[]>([])
  const [loadingDeliveryPoints, setLoadingDeliveryPoints] = useState(false)
  
  // Packaging & Discount
  const [packagingOptions, setPackagingOptions] = useState<PackagingOption[]>([])
  const [loadingPackaging, setLoadingPackaging] = useState(false)
  const [selectedPackaging, setSelectedPackaging] = useState("")
  const [discountCode, setDiscountCode] = useState("")
  const [discountApplied, setDiscountApplied] = useState(false)
  const [validatingDiscount, setValidatingDiscount] = useState(false)
  
  // Order Totals
  const [orderTotals, setOrderTotals] = useState<OrderTotals | null>(null)
  const [calculatingTotals, setCalculatingTotals] = useState(false)
  
  // Subscription Toggle
  const [useSubscription, setUseSubscription] = useState(true)

  // Form State
  const [phoneNumber, setPhoneNumber] = useState("")
  const [deliveryType, setDeliveryType] = useState<"home" | "pickup">("home")
  const [homeAddress, setHomeAddress] = useState("")
  const [specialInstructions, setSpecialInstructions] = useState("")
  const [deliveryDate, setDeliveryDate] = useState("")
  const [timeSlot, setTimeSlot] = useState("")

  const { addToast, toasts, removeToast } = useToast()
  const router = useRouter()

  // Memoize filtered delivery points
  const filteredDeliveryPoints = useMemo(() => {
    if (!selectedLocation) return []
    return allDeliveryPoints.filter(
      point => point.location.toLowerCase() === selectedLocation.toLowerCase()
    )
  }, [selectedLocation, allDeliveryPoints])

  // Check if pickup is available
  const isPickupAvailable = filteredDeliveryPoints.length > 0

  // Get available delivery dates (Thu-Sat)
  const deliveryDates = useMemo(() => {
    const dates: Array<{ value: string; label: string }> = []
    const today = new Date()

    for (let i = 1; i <= 14; i++) {
      const date = new Date(today)
      date.setDate(today.getDate() + i)
      const dayOfWeek = date.getDay()

      if (dayOfWeek === 4 || dayOfWeek === 5 || dayOfWeek === 6) {
        const dayName = date.toLocaleDateString("en-US", { weekday: "long" })
        const dateStr = date.toLocaleDateString("en-US", { month: "short", day: "numeric" })
        dates.push({
          value: date.toISOString().split("T")[0],
          label: `${dayName}, ${dateStr}`,
        })
      }

      if (dates.length >= 3) break
    }

    return dates
  }, [])

  const timeSlots = [
    { value: "morning", label: "Morning (9:00 AM - 12:00 PM)" },
    { value: "afternoon", label: "Afternoon (12:00 PM - 4:00 PM)" },
    { value: "evening", label: "Evening (4:00 PM - 7:00 PM)" },
  ]

  // Organize packaging options with proper order
  const organizedPackagingOptions = useMemo(() => {
    const nylon = packagingOptions.filter(opt => 
      opt.name.toLowerCase().includes('nylon') || opt.name.toLowerCase().includes('bag')
    )
    const carton = packagingOptions.filter(opt => 
      opt.name.toLowerCase().includes('carton') || opt.name.toLowerCase().includes('box')
    )
    const noPackaging = packagingOptions.filter(opt => 
      opt.name.toLowerCase().includes('no packaging') || opt.fee === 0
    )
    const others = packagingOptions.filter(opt => 
      !nylon.includes(opt) && !carton.includes(opt) && !noPackaging.includes(opt)
    )

    return [...nylon, ...others, ...carton, ...noPackaging]
  }, [packagingOptions])

  // Fetch delivery locations
  const fetchDeliveryLocations = useCallback(async () => {
    try {
      const response = await ordersApi.getDeliveryLocations()
      if (response.success && response.data) {
        setDeliveryLocations(response.data)
        if (response.data.length > 0 && !selectedLocation) {
          setSelectedLocation(response.data[0].slug)
        }
      }
    } catch (error) {
      console.error("Error fetching delivery locations:", error)
      addToast({
        title: "Error",
        description: "Failed to load delivery locations.",
        type: "error",
      })
    }
  }, [selectedLocation, addToast])

  // Fetch ALL delivery points
  const fetchAllDeliveryPoints = useCallback(async () => {
    try {
      setLoadingDeliveryPoints(true)
      const response = await ordersApi.getDeliveryPoints()

      if (response.success && response.data) {
        setAllDeliveryPoints(response.data)
      } else {
        setAllDeliveryPoints([])
      }
    } catch (error) {
      console.error("Error fetching delivery points:", error)
      setAllDeliveryPoints([])
    } finally {
      setLoadingDeliveryPoints(false)
    }
  }, [])

  // Fetch packaging options
  const fetchPackagingOptions = useCallback(async () => {
    try {
      setLoadingPackaging(true)
      const response = await ordersApi.getPackagingOptions()

      if (response.success && response.data) {
        const options = response.data
        setPackagingOptions(options)
        
        // Don't auto-select - force user to choose
        // Find the first non-zero fee option (nylon) and select it by default
        const defaultOption = options.find((opt: PackagingOption) => opt.fee > 0)
        if (defaultOption) {
          setSelectedPackaging(defaultOption.id)
        }
      }
    } catch (error) {
      console.error("Error fetching packaging options:", error)
      addToast({
        title: "Error",
        description: "Failed to load packaging options.",
        type: "error",
      })
    } finally {
      setLoadingPackaging(false)
    }
  }, [addToast])

  // Fetch cart
  const fetchCart = useCallback(async () => {
    try {
      setLoading(true)
      const response = await ordersApi.getCart()

      if (response.success && response.data) {
        const cartItems = response.data.items || []
        setCart(cartItems)

        if (cartItems.length === 0) {
          addToast({
            title: "Empty Cart",
            description: "Your cart is empty. Add items to proceed.",
            type: "error",
          })
          router.push("/cart")
          return
        }
      } else {
        router.push("/cart")
        return
      }
    } catch (error) {
      console.error("Error loading cart:", error)
      addToast({
        title: "Error",
        description: "Failed to load cart data.",
        type: "error",
      })
      router.push("/cart")
    } finally {
      setLoading(false)
    }
  }, [router, addToast])

  // Calculate order totals
  const calculateTotals = useCallback(async () => {
    if (cart.length === 0 || !selectedLocation) return

    try {
      setCalculatingTotals(true)
      
      const requestData = {
        delivery_location: selectedLocation,
        packaging_option_id: selectedPackaging || undefined,
        discount_code: discountApplied ? discountCode : undefined,
        use_subscription: useSubscription,
        phone_number: phoneNumber
      }

      console.log("🔄 [Frontend] Calculate totals request:", requestData)

      const response = await ordersApi.calculateTotals(requestData)

      if (response.success && response.data) {
        setOrderTotals(response.data)
      }
    } catch (error) {
      console.error("Error calculating totals:", error)
    } finally {
      setCalculatingTotals(false)
    }
  }, [cart.length, selectedLocation, selectedPackaging, discountCode, discountApplied, useSubscription, phoneNumber])

  // Validate discount code
  const handleValidateDiscount = async () => {
    if (!discountCode.trim()) {
      addToast({
        title: "Error",
        description: "Please enter a discount code.",
        type: "error",
      })
      return
    }

    try {
      setValidatingDiscount(true)
      const response = await ordersApi.validateDiscountCode(discountCode)

      if (response.success) {
        setDiscountApplied(true)
        addToast({
          title: "Discount Applied!",
          description: `Discount code "${discountCode}" has been applied.`,
          type: "success",
        })
      }
    } catch (error: any) {
      addToast({
        title: "Invalid Code",
        description: error.message || "The discount code is invalid or expired.",
        type: "error",
      })
    } finally {
      setValidatingDiscount(false)
    }
  }

  const handleRemoveDiscount = () => {
    setDiscountCode("")
    setDiscountApplied(false)
    addToast({
      title: "Discount Removed",
      description: "Discount has been removed from your order.",
      type: "success",
    })
  }

  // Initialize data on mount
  useEffect(() => {
    fetchCart()
    fetchDeliveryLocations()
    fetchAllDeliveryPoints()
    fetchPackagingOptions()
  }, [fetchCart, fetchDeliveryLocations, fetchAllDeliveryPoints, fetchPackagingOptions])

  // Recalculate totals when dependencies change
  useEffect(() => {
    if (cart.length > 0 && selectedLocation && selectedPackaging) {
      const timer = setTimeout(() => {
        calculateTotals()
      }, 500)
      return () => clearTimeout(timer)
    }
  }, [cart.length, selectedLocation, selectedPackaging, discountApplied, useSubscription, phoneNumber, calculateTotals])

  // Format phone number
  const formatPhoneNumber = (value: string): string => {
    const cleaned = value.replace(/\D/g, '')
    if (cleaned.length <= 11) {
      return cleaned
    }
    return cleaned.slice(0, 11)
  }

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPhoneNumber(e.target.value)
    setPhoneNumber(formatted)
  }

  const validateForm = (): boolean => {
    const errors: string[] = []

    if (!selectedLocation) errors.push("Please select a delivery location")
    if (!phoneNumber || phoneNumber.length < 10) errors.push("Please enter a valid phone number")
    if (!selectedPackaging) errors.push("Please select a packaging option")
    if (!deliveryDate) errors.push("Please select a delivery date")
    if (!timeSlot) errors.push("Please select a time slot")
    if (!homeAddress.trim()) errors.push("Please enter your delivery address")

    // Check if "No Packaging" is selected
    const selectedOption = packagingOptions.find(opt => opt.id === selectedPackaging)
    if (selectedOption && (selectedOption.name.toLowerCase().includes('no packaging') || selectedOption.fee === 0)) {
      errors.push("Please select a valid packaging option (Nylon or Carton)")
    }

    if (errors.length > 0) {
      addToast({
        title: "Missing Information",
        description: errors[0],
        type: "error",
      })
      return false
    }

    return true
  }

  const handleProceedToPayment = async () => {
    if (!validateForm()) return

    setSubmitting(true)

    try {
      console.log("[Checkout] Initializing payment...")
      
      const response = await ordersApi.initializePayment({
        delivery_date: deliveryDate,
        delivery_address: homeAddress,
        delivery_location: selectedLocation,
        delivery_notes: specialInstructions,
        packaging_option_id: selectedPackaging,
        discount_code: discountApplied ? discountCode : undefined,
        use_subscription: useSubscription,
        phone_number: phoneNumber,
      })

      if (response.success && response.data) {
        console.log("[Checkout] Payment initialized successfully")
        
        addToast({
          title: "Order Created Successfully!",
          description: "Redirecting to payment...",
          type: "success",
        })

        setTimeout(() => {
          window.location.href = response.data.authorization_url
        }, 1000)
      } else {
        throw new Error(response.message || response.error || "Failed to initialize payment")
      }
    } catch (error: any) {
      console.error("Error creating order:", error)
      addToast({
        title: "Order Failed",
        description: error.message || "Failed to create your order. Please try again.",
        type: "error",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const selectedLocationData = useMemo(
    () => deliveryLocations.find(loc => loc.slug === selectedLocation),
    [deliveryLocations, selectedLocation]
  )

  // Check if packaging option is "No Packaging"
  const isNoPackagingSelected = useMemo(() => {
    const selectedOption = packagingOptions.find(opt => opt.id === selectedPackaging)
    return selectedOption && (selectedOption.name.toLowerCase().includes('no packaging') || selectedOption.fee === 0)
  }, [selectedPackaging, packagingOptions])

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <DashboardNavbar selectedLocation={selectedLocation} cartItemCount={0} />
        <div className="max-w-7xl mx-auto px-4 py-6 sm:py-8">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-200 rounded w-1/4"></div>
            <div className="h-64 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <DashboardNavbar selectedLocation={selectedLocation} cartItemCount={cart.length} />

      <div className="max-w-7xl mx-auto px-4 py-6 sm:py-8">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">Checkout</h1>
          <p className="text-sm sm:text-base text-muted-foreground">Complete your order details</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          <div className="lg:col-span-2 space-y-4 sm:space-y-6">
            {/* Subscription Toggle Card */}
            {orderTotals?.has_subscription && (
              <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-blue-50">
                <CardContent className="pt-4 sm:pt-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start space-x-3 flex-1 min-w-0">
                      <Sparkles className="h-5 w-5 text-purple-600 mt-0.5 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-purple-900 text-sm sm:text-base">Use Subscription Benefits</h3>
                        <p className="text-xs sm:text-sm text-purple-700 mt-1">
                          {orderTotals.available_slots} slot{orderTotals.available_slots !== 1 ? 's' : ''} available
                          {useSubscription && orderTotals.slots_to_use > 0 && (
                            <span className="block mt-1 text-purple-600 font-medium">
                              Save ₦{orderTotals.subscription_savings.toLocaleString()} on this order
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={useSubscription}
                      onCheckedChange={setUseSubscription}
                      disabled={orderTotals.available_slots === 0}
                      className="flex-shrink-0"
                    />
                  </div>
                  {!useSubscription && (
                    <div className="mt-3 p-2 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-800 flex items-start space-x-2">
                      <AlertCircle className="h-3 w-3 mt-0.5 flex-shrink-0" />
                      <span>You're paying for delivery & packaging. Toggle on to get them FREE with your subscription.</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Subscription Info */}
            {orderTotals?.uses_subscription && orderTotals.slots_to_use > 0 && (
              <Card className="border-blue-200 bg-blue-50">
                <CardContent className="pt-4 sm:pt-6">
                  <div className="flex items-start space-x-3">
                    <TrendingDown className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-blue-900 text-sm sm:text-base">Subscription Benefits Applied</h3>
                      <p className="text-xs sm:text-sm text-blue-700 mt-1">
                        Using {orderTotals.slots_to_use} of {orderTotals.available_slots} available slots
                      </p>
                      <p className="text-xs text-blue-600 mt-2">
                        You pay for products & grinding, but delivery and packaging are FREE!
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Contact Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2 text-base sm:text-lg">
                  <Phone className="h-5 w-5" />
                  <span>Contact Information</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="phone" className="text-sm sm:text-base">Phone Number *</Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="08012345678"
                    value={phoneNumber}
                    onChange={handlePhoneChange}
                    maxLength={11}
                    className="text-base"
                  />
                  <p className="text-xs text-muted-foreground">We'll use this to contact you about your delivery</p>
                </div>
              </CardContent>
            </Card>

            {/* Delivery Location Selection */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2 text-base sm:text-lg">
                  <MapPin className="h-5 w-5" />
                  <span>Delivery Location</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="location" className="text-sm sm:text-base">Location *</Label>
                  <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                    <SelectTrigger className="text-base">
                      <SelectValue placeholder="Choose your location" />
                    </SelectTrigger>
                    <SelectContent>
                      {deliveryLocations.map((location) => (
                        <SelectItem key={location.id} value={location.slug}>
                          <div>
                            <div className="font-medium">{location.name}</div>
                            <div className="text-xs text-muted-foreground">
                              {location.delivery_points_count} pickup points available
                            </div>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedLocationData && (
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded text-xs sm:text-sm">
                    <p className="text-blue-900 font-medium">{selectedLocationData.name}</p>
                    <p className="text-blue-700 text-xs mt-1">
                      Heavy items: ₦{selectedLocationData.delivery_fee_heavy.toLocaleString()} • Light items: ₦{selectedLocationData.delivery_fee_light.toLocaleString()}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Delivery Method */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2 text-base sm:text-lg">
                  <Package className="h-5 w-5" />
                  <span>Delivery Method</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <RadioGroup value={deliveryType} onValueChange={(value: "home" | "pickup") => setDeliveryType(value)}>
                  {/* Home Delivery - Active */}
                  <div className="flex items-center space-x-2 p-3 border-2 border-primary rounded-lg bg-white">
                    <RadioGroupItem value="home" id="home" />
                    <Label htmlFor="home" className="flex-1 cursor-pointer flex items-center text-sm sm:text-base">
                      <Home className="h-4 w-4 mr-2 flex-shrink-0" />
                      <span className="font-medium">Home Delivery</span>
                    </Label>
                  </div>
                  
                  {/* Pickup Point - Visible but disabled */}
                  <div className="relative">
                    <div className="flex items-center space-x-2 p-3 border rounded-lg bg-gray-50 opacity-60">
                      <RadioGroupItem value="pickup" id="pickup" disabled />
                      <Label htmlFor="pickup" className="flex-1 flex items-center text-sm sm:text-base cursor-not-allowed">
                        <Package className="h-4 w-4 mr-2 flex-shrink-0" />
                        <span>Pickup Point</span>
                      </Label>
                      <span className="bg-orange-500 text-white px-2 py-0.5 rounded-full text-xs font-semibold">
                        Coming Soon
                      </span>
                    </div>
                  </div>
                </RadioGroup>

                <div className="space-y-2 pt-2">
                  <Label htmlFor="address" className="text-sm sm:text-base">Delivery Address *</Label>
                  <Textarea
                    id="address"
                    placeholder="Enter your full delivery address with landmarks"
                    value={homeAddress}
                    onChange={(e) => setHomeAddress(e.target.value)}
                    rows={3}
                    className="text-base resize-none"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="special-instructions" className="text-sm sm:text-base">Special Instructions (Optional)</Label>
                  <Textarea
                    id="special-instructions"
                    placeholder="Any special delivery instructions (e.g., gate code, security instructions)"
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                    rows={2}
                    className="text-base resize-none"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Delivery Schedule */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2 text-base sm:text-lg">
                  <Clock className="h-5 w-5" />
                  <span>Delivery Schedule</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="delivery-date" className="text-sm sm:text-base">Delivery Date *</Label>
                  <Select value={deliveryDate} onValueChange={setDeliveryDate}>
                    <SelectTrigger className="text-base">
                      <SelectValue placeholder="Select delivery date" />
                    </SelectTrigger>
                    <SelectContent>
                      {deliveryDates.map((date) => (
                        <SelectItem key={date.value} value={date.value}>
                          {date.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="time-slot" className="text-sm sm:text-base">Time Slot *</Label>
                  <Select value={timeSlot} onValueChange={setTimeSlot}>
                    <SelectTrigger className="text-base">
                      <SelectValue placeholder="Select time slot" />
                    </SelectTrigger>
                    <SelectContent>
                      {timeSlots.map((slot) => (
                        <SelectItem key={slot.value} value={slot.value}>
                          {slot.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Packaging Options - REQUIRED */}
            {packagingOptions.length > 0 && (
              <Card className="border-orange-200">
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2 text-base sm:text-lg">
                    <Gift className="h-5 w-5" />
                    <span>Packaging Option * <span className="text-sm font-normal text-muted-foreground">(Required)</span></span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {loadingPackaging ? (
                    <div className="animate-pulse h-20 bg-gray-200 rounded"></div>
                  ) : (
                    <>
                      <RadioGroup value={selectedPackaging} onValueChange={setSelectedPackaging}>
                        {organizedPackagingOptions.map((option) => {
                          const isNoPackaging = option.name.toLowerCase().includes('no packaging') || option.fee === 0
                          const isDisabled = isNoPackaging
                          
                          return (
                            <div
                              key={option.id}
                              className={`flex items-start space-x-2 p-3 border rounded-lg transition-colors ${
                                isDisabled
                                  ? 'bg-gray-50 opacity-50 cursor-not-allowed'
                                  : selectedPackaging === option.id
                                  ? 'border-primary bg-primary/5 hover:bg-primary/10 cursor-pointer'
                                  : 'hover:bg-gray-50 cursor-pointer'
                              }`}
                            >
                              <RadioGroupItem 
                                value={option.id} 
                                id={option.id} 
                                className="mt-1" 
                                disabled={isDisabled}
                              />
                              <Label 
                                htmlFor={option.id} 
                                className={`flex-1 ${isDisabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                              >
                                <div className="font-medium text-sm sm:text-base flex items-center gap-2">
                                  {option.name}
                                  {isDisabled && (
                                    <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-normal">
                                      Not Available
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs sm:text-sm text-muted-foreground mt-1">{option.description}</div>
                                <div className={`text-sm font-medium mt-1 ${isDisabled ? 'text-gray-400' : 'text-blue-600'}`}>
                                  {option.fee === 0 ? "Free" : `₦${option.fee.toLocaleString()}`}
                                </div>
                              </Label>
                            </div>
                          )
                        })}
                      </RadioGroup>
                      
                      {isNoPackagingSelected && (
                        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800 flex items-start space-x-2">
                          <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                          <span>Please select a valid packaging option (Nylon or Carton) to proceed.</span>
                        </div>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Discount Code */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base sm:text-lg">Discount Code (Optional)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {!discountApplied ? (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Input
                      placeholder="Enter discount code"
                      value={discountCode}
                      onChange={(e) => setDiscountCode(e.target.value.toUpperCase())}
                      disabled={validatingDiscount}
                      className="text-base"
                    />
                    <Button
                      onClick={handleValidateDiscount}
                      variant="outline"
                      disabled={validatingDiscount || !discountCode.trim()}
                      className="w-full sm:w-auto whitespace-nowrap"
                    >
                      {validatingDiscount ? "Validating..." : "Apply"}
                    </Button>
                  </div>
                ) : (
                  <div className="flex justify-between items-center p-3 bg-green-50 border border-green-200 rounded-lg">
                    <div>
                      <p className="font-medium text-green-800 text-sm sm:text-base">Code: {discountCode}</p>
                      <p className="text-xs sm:text-sm text-green-600">
                        Discount: ₦{orderTotals?.discount_amount?.toLocaleString() || 0}
                      </p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={handleRemoveDiscount} className="text-red-600">
                      Remove
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Scroll indicator for mobile - Hidden on desktop */}
            <div className="lg:hidden flex justify-center items-center py-4 animate-bounce">
              <div className="text-center">
                <ChevronDown className="h-6 w-6 mx-auto text-primary" />
                <p className="text-xs text-muted-foreground mt-1">Scroll down to view order summary</p>
              </div>
            </div>
          </div>

          {/* Order Summary - Sticky on Desktop */}
          <div className="space-y-4 sm:space-y-6">
            {/* Desktop scroll indicator */}
            <div className="hidden lg:flex justify-center items-center animate-bounce mb-2">
              <div className="text-center">
                <ChevronDown className="h-5 w-5 mx-auto text-primary" />
                <p className="text-xs text-muted-foreground mt-1">More info below</p>
              </div>
            </div>

            <Card className="lg:sticky lg:top-4">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2 text-base sm:text-lg">
                  <Package className="h-5 w-5" />
                  <span>Order Summary</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {calculatingTotals ? (
                  <div className="animate-pulse space-y-2">
                    <div className="h-4 bg-gray-200 rounded"></div>
                    <div className="h-4 bg-gray-200 rounded"></div>
                    <div className="h-4 bg-gray-200 rounded"></div>
                  </div>
                ) : (
                  <>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {cart.map((item) => (
                        <div key={item.id} className="flex justify-between text-xs sm:text-sm gap-2">
                          <span className="flex-1 pr-2 line-clamp-2">
                            {item.product_name} ({item.pen_size_name}) × {item.quantity}
                          </span>
                          <span className="font-medium whitespace-nowrap">₦{item.subtotal.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>

                    <Separator />

                    {orderTotals && (
                      <>
                        <div className="flex justify-between text-sm sm:text-base">
                          <span>Subtotal</span>
                          <span>₦{orderTotals.subtotal.toLocaleString()}</span>
                        </div>

                        {orderTotals.uses_subscription && orderTotals.subscription_savings > 0 && (
                          <div className="flex justify-between text-green-600 font-medium text-sm sm:text-base">
                            <span>Subscription Savings</span>
                            <span>-₦{orderTotals.subscription_savings.toLocaleString()}</span>
                          </div>
                        )}

                        {orderTotals.grinding_fee > 0 && (
                          <div className="flex justify-between text-xs sm:text-sm">
                            <span>Grinding Fee</span>
                            <span>₦{orderTotals.grinding_fee.toLocaleString()}</span>
                          </div>
                        )}

                        {orderTotals.packaging_fee > 0 && (
                          <div className="flex justify-between text-xs sm:text-sm">
                            <span>Packaging Fee</span>
                            <span>₦{orderTotals.packaging_fee.toLocaleString()}</span>
                          </div>
                        )}

                        <div className="flex justify-between text-xs sm:text-sm">
                          <span>Delivery Fee</span>
                          <span>
                            {orderTotals.logistics_fee === 0 ? (
                              <span className="text-green-600 font-medium">FREE</span>
                            ) : (
                              `₦${orderTotals.logistics_fee.toLocaleString()}`
                            )}
                          </span>
                        </div>

                        {orderTotals.discount_amount > 0 && (
                          <div className="flex justify-between text-green-600 text-xs sm:text-sm">
                            <span>Promo Discount</span>
                            <span>-₦{orderTotals.discount_amount.toLocaleString()}</span>
                          </div>
                        )}

                        {orderTotals.vat_amount > 0 && (
                          <div className="flex justify-between text-xs sm:text-sm">
                            <span>VAT (7.5%)</span>
                            <span>₦{orderTotals.vat_amount.toLocaleString()}</span>
                          </div>
                        )}

                        <Separator />

                        <div className="flex justify-between font-semibold text-base sm:text-lg">
                          <span>Total Amount</span>
                          <span>₦{orderTotals.grand_total.toLocaleString()}</span>
                        </div>
                      </>
                    )}

                    <Button
                      onClick={handleProceedToPayment}
                      className="w-full h-11 sm:h-12 text-sm sm:text-base font-semibold"
                      disabled={submitting || calculatingTotals || !selectedLocation || !selectedPackaging || isNoPackagingSelected}
                    >
                      <CreditCard className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
                      {submitting ? "Processing..." : `Pay ₦${orderTotals?.grand_total.toLocaleString() || 0}`}
                    </Button>

                    <Button
                      variant="outline"
                      className="w-full text-sm sm:text-base"
                      onClick={() => router.push("/cart")}
                      disabled={submitting}
                    >
                      Back to Cart
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Subscription CTA */}
            {!orderTotals?.has_subscription && selectedLocationData && (
              <Card className="border-purple-200 bg-purple-50">
                <CardContent className="pt-4 sm:pt-6">
                  <div className="space-y-3">
                    <div className="flex items-start space-x-3">
                      <Sparkles className="h-5 w-5 text-purple-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <h3 className="font-semibold text-purple-900 text-sm sm:text-base">Want to Save More?</h3>
                        <p className="text-xs sm:text-sm text-purple-700 mt-1">
                          Subscribe to get free delivery every week!
                        </p>
                      </div>
                    </div>
                    <div className="pl-8 space-y-1 text-xs sm:text-sm text-purple-800">
                      <p>• Free delivery on all orders</p>
                      <p>• Free packaging included</p>
                      <p>• Use your weekly slots</p>
                      <p>• Only ₦{selectedLocationData.subscription_price.toLocaleString()}/month for {selectedLocationData.name}</p>
                    </div>
                    <Button
                      variant="outline"
                      className="w-full border-purple-300 text-purple-700 hover:bg-purple-100 text-sm sm:text-base"
                      onClick={() => router.push("/subscriptions")}
                    >
                      Learn More About Subscriptions
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
      <ToastContainer toasts={toasts} onClose={removeToast} />
      
      <style jsx global>{`
        @keyframes bounce {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-10px);
          }
        }
        
        .animate-bounce {
          animation: bounce 2s infinite;
        }

        /* Smooth scrolling for better UX */
        html {
          scroll-behavior: smooth;
        }

        /* Custom scrollbar for cart items */
        .overflow-y-auto::-webkit-scrollbar {
          width: 6px;
        }

        .overflow-y-auto::-webkit-scrollbar-track {
          background: #f1f1f1;
          border-radius: 3px;
        }

        .overflow-y-auto::-webkit-scrollbar-thumb {
          background: #888;
          border-radius: 3px;
        }

        .overflow-y-auto::-webkit-scrollbar-thumb:hover {
          background: #555;
        }
      `}</style>
    </div>
  )
}