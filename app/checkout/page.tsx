"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { DashboardNavbar } from "@/components/dashboard-navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import {
  Package,
  CreditCard,
  MapPin,
  Home,
  Clock,
  Gift,
  Sparkles,
  AlertCircle,
  TrendingDown,
  Phone,
  ChevronDown,
  XCircle,
} from "lucide-react";
import { ToastContainer } from "@/components/ui/toast";
import { ordersApi } from "@/lib/orders";

interface CartItem {
  id: string;
  product_id: string;
  product_name: string;
  pen_size_id: string;
  pen_size_name: string;
  quantity: number;
  unit_price: number;
  grinding_fee: number;
  needs_grinding: boolean;
  subtotal: number;
  is_heavy: boolean;
}

interface DeliveryLocation {
  id: string;
  name: string;
  slug: string;
  subscription_price: number;
  delivery_fee_heavy: number;
  delivery_fee_light: number;
  is_active: boolean;
  delivery_points_count: number;
}

interface DeliveryPoint {
  id: string;
  name: string;
  address: string;
  location: string;
  contact_phone?: string;
  contact_name?: string;
  landmark?: string;
  operating_hours?: string;
}

interface PackagingOption {
  id: string;
  name: string;
  description: string;
  fee: number;
  active: boolean;
}

interface OrderTotals {
  subtotal: number;
  grinding_fee: number;
  packaging_fee: number;
  logistics_fee: number;
  discount_amount: number;
  vat_amount: number;
  grand_total: number;
  uses_subscription: boolean;
  has_subscription: boolean;
  available_slots: number;
  slots_to_use: number;
  subscription_id: string | null;
  subscription_savings: number;
}

interface LocationArea {
  id: string;
  name: string;
  description: string;
}

export default function CheckoutPage() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Location & Delivery
  const [deliveryLocations, setDeliveryLocations] = useState<
    DeliveryLocation[]
  >([]);
  const [selectedLocation, setSelectedLocation] = useState("");
  const [allDeliveryPoints, setAllDeliveryPoints] = useState<DeliveryPoint[]>(
    []
  );
  const [loadingDeliveryPoints, setLoadingDeliveryPoints] = useState(false);

  // Enhanced Address System
  const [selectedArea, setSelectedArea] = useState("");
  const [streetAddress, setStreetAddress] = useState("");
  const [landmark, setLandmark] = useState("");

  // Packaging & Discount
  const [packagingOptions, setPackagingOptions] = useState<PackagingOption[]>(
    []
  );
  const [loadingPackaging, setLoadingPackaging] = useState(false);
  const [selectedPackaging, setSelectedPackaging] = useState("");
  const [discountCode, setDiscountCode] = useState("");
  const [discountApplied, setDiscountApplied] = useState(false);
  const [validatingDiscount, setValidatingDiscount] = useState(false);
  const [discountError, setDiscountError] = useState<string | null>(null);

  // Order Totals
  const [orderTotals, setOrderTotals] = useState<OrderTotals | null>(null);
  const [calculatingTotals, setCalculatingTotals] = useState(false);

  // Subscription Toggle
  const [useSubscription, setUseSubscription] = useState(true);

  // Form State
  const [phoneNumber, setPhoneNumber] = useState("");
  const [deliveryType, setDeliveryType] = useState<"home" | "pickup">("home");
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [timeSlot, setTimeSlot] = useState("");

  const { addToast, toasts, removeToast } = useToast();
  const router = useRouter();

  // Location areas mapping - Frontend only
  const getLocationAreas = (location: string): LocationArea[] => {
    const areasMap = {
      yaba: [
        { id: "sabo", name: "Sabo", description: "Central commercial area" },
        {
          id: "ebute_metta",
          name: "Ebute-Metta",
          description: "Bordering residential area",
        },
        { id: "makar", name: "Makoko", description: "Waterfront community" },
        { id: "alagomeji", name: "Alagomeji", description: "Residential area" },
        { id: "iwaya", name: "Iwaya", description: "Residential area" },
        { id: "jibowu", name: "Jibowu", description: "Major transit point" },
        {
          id: "tejuosho",
          name: "Tejuosho",
          description: "Market and commercial area",
        },
        {
          id: "unilag",
          name: "UNILAG Area",
          description: "University campus area",
        },
        {
          id: "yabatech",
          name: "YABATECH Area",
          description: "College campus area",
        },
        {
          id: "herbert_macaulay",
          name: "Herbert Macaulay Way",
          description: "Tech hub with offices",
        },
        {
          id: "fadipe",
          name: "Fadipe Street",
          description: "Residential street",
        },
        {
          id: "abule_ijesha",
          name: "Abule Ijesha",
          description: "Residential community",
        },
      ],
      lekki: [
        {
          id: "lekki_phase_1",
          name: "Lekki Phase 1",
          description: "Older, more established area",
        },
        {
          id: "lekki_phase_2",
          name: "Lekki Phase 2",
          description: "Expansive area with private estates",
        },
        {
          id: "maroko",
          name: "Maroko",
          description: "One of the oldest settlements",
        },
        {
          id: "osapa_london",
          name: "Osapa London",
          description: "Planned residential area",
        },
        {
          id: "ajah",
          name: "Ajah",
          description: "Gateway to main Lekki phases",
        },
        { id: "badore", name: "Badore", description: "Residential area" },
        {
          id: "victoria_garden_city",
          name: "Victoria Garden City (VGC)",
          description: "High-end estate",
        },
        {
          id: "oniru_estate",
          name: "Oniru Estate",
          description: "Beachfront area",
        },
        {
          id: "sangotedo",
          name: "Sangotedo",
          description: "Rapidly developing area",
        },
        {
          id: "awoyaya",
          name: "Awoyaya",
          description: "Growing residential area",
        },
        {
          id: "ibeju_lekki",
          name: "Ibeju-Lekki",
          description: "Extended zone to Free Trade Zone",
        },
        {
          id: "chevron_drive",
          name: "Chevron Drive",
          description: "Major artery with businesses",
        },
        {
          id: "admiralty_way",
          name: "Admiralty Way",
          description: "Commercial corridor",
        },
      ],
      ikeja: [
        {
          id: "alausa",
          name: "Alausa",
          description: "Lagos State Government area",
        },
        {
          id: "oregun",
          name: "Oregun",
          description: "Industrial and business area",
        },
        {
          id: "opebi",
          name: "Opebi",
          description: "Residential and commercial area",
        },
        {
          id: "allen_avenue",
          name: "Allen Avenue",
          description: "Business and nightlife hub",
        },
        {
          id: "adeniyi_jones",
          name: "Adeniyi Jones",
          description: "Commercial area",
        },
        { id: "ogba", name: "Ogba", description: "Adjacent residential area" },
        { id: "ilupeju", name: "Ilupeju", description: "Industrial estate" },
        {
          id: "gra_ikeja",
          name: "GRA Ikeja",
          description: "Government Residential Area",
        },
        {
          id: "airport_road",
          name: "Airport Road",
          description: "Major transit corridor",
        },
        {
          id: "computer_village",
          name: "Computer Village",
          description: "Tech market hub",
        },
        {
          id: "obafemi_awolowo_way",
          name: "Obafemi Awolowo Way",
          description: "Banking and offices",
        },
      ],
      surulere: [
        {
          id: "adeniran_ogunsanya",
          name: "Adeniran Ogunsanya (A.O.)",
          description: "Main commercial street",
        },
        {
          id: "bode_thomas",
          name: "Bode Thomas",
          description: "Commercial area",
        },
        {
          id: "ojuelegba",
          name: "Ojuelegba",
          description: "Major transit hub",
        },
        { id: "itire", name: "Itire", description: "Residential area" },
        { id: "lawanson", name: "Lawanson", description: "Residential area" },
        { id: "coker", name: "Coker", description: "Residential area" },
        { id: "aguda", name: "Aguda", description: "Residential area" },
        { id: "ijesha", name: "Ijesha", description: "Residential area" },
        {
          id: "stadium_complex",
          name: "Stadium Complex",
          description: "Sports and events area",
        },
        {
          id: "western_avenue",
          name: "Western Avenue",
          description: "Major highway",
        },
        {
          id: "animashaun",
          name: "Animashaun",
          description: "Residential area",
        },
        { id: "iponri", name: "Iponri", description: "Residential area" },
      ],
    };

    return areasMap[location as keyof typeof areasMap] || [];
  };

  // Generate full address for preview and submission
  const generateFullAddress = (): string => {
    const area = getLocationAreas(selectedLocation).find(
      (a) => a.id === selectedArea
    );
    const parts = [];

    if (streetAddress) parts.push(streetAddress);
    if (area) parts.push(area.name);
    if (landmark) parts.push(`Near ${landmark}`);
    if (selectedLocationData) parts.push(selectedLocationData.name);

    return parts.join(", ");
  };

  // Memoize filtered delivery points
  const filteredDeliveryPoints = useMemo(() => {
    if (!selectedLocation) return [];
    return allDeliveryPoints.filter(
      (point) => point.location.toLowerCase() === selectedLocation.toLowerCase()
    );
  }, [selectedLocation, allDeliveryPoints]);

  // Check if pickup is available
  const isPickupAvailable = filteredDeliveryPoints.length > 0;

  // Get available delivery dates (Thu-Sat)
  const deliveryDates = useMemo(() => {
    const dates: Array<{ value: string; label: string }> = [];
    const today = new Date();

    for (let i = 1; i <= 14; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      const dayOfWeek = date.getDay();

      if (dayOfWeek === 4 || dayOfWeek === 5 || dayOfWeek === 6) {
        const dayName = date.toLocaleDateString("en-US", { weekday: "long" });
        const dateStr = date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        });
        dates.push({
          value: date.toISOString().split("T")[0],
          label: `${dayName}, ${dateStr}`,
        });
      }

      if (dates.length >= 3) break;
    }

    return dates;
  }, []);

  const timeSlots = [
    { value: "morning", label: "Morning (9:00 AM - 12:00 PM)" },
    { value: "afternoon", label: "Afternoon (12:00 PM - 4:00 PM)" },
    { value: "evening", label: "Evening (4:00 PM - 7:00 PM)" },
  ];

  // Organize packaging options with proper order
  const organizedPackagingOptions = useMemo(() => {
    const nylon = packagingOptions.filter(
      (opt) =>
        opt.name.toLowerCase().includes("nylon") ||
        opt.name.toLowerCase().includes("bag")
    );
    const carton = packagingOptions.filter(
      (opt) =>
        opt.name.toLowerCase().includes("carton") ||
        opt.name.toLowerCase().includes("box")
    );
    const noPackaging = packagingOptions.filter(
      (opt) => opt.name.toLowerCase().includes("no packaging") || opt.fee === 0
    );
    const others = packagingOptions.filter(
      (opt) =>
        !nylon.includes(opt) &&
        !carton.includes(opt) &&
        !noPackaging.includes(opt)
    );

    return [...nylon, ...others, ...carton, ...noPackaging];
  }, [packagingOptions]);

  // Fetch delivery locations
  const fetchDeliveryLocations = useCallback(async () => {
    try {
      const response = await ordersApi.getDeliveryLocations();
      if (response.success && response.data) {
        setDeliveryLocations(response.data);
        if (response.data.length > 0 && !selectedLocation) {
          setSelectedLocation(response.data[0].slug);
        }
      }
    } catch (error) {
      console.error("Error fetching delivery locations:", error);
      addToast({
        title: "Error",
        description: "Failed to load delivery locations.",
        type: "error",
      });
    }
  }, [selectedLocation, addToast]);

  // Fetch ALL delivery points
  const fetchAllDeliveryPoints = useCallback(async () => {
    try {
      setLoadingDeliveryPoints(true);
      const response = await ordersApi.getDeliveryPoints();

      if (response.success && response.data) {
        setAllDeliveryPoints(response.data);
      } else {
        setAllDeliveryPoints([]);
      }
    } catch (error) {
      console.error("Error fetching delivery points:", error);
      setAllDeliveryPoints([]);
    } finally {
      setLoadingDeliveryPoints(false);
    }
  }, []);

  // Fetch packaging options
  const fetchPackagingOptions = useCallback(async () => {
    try {
      setLoadingPackaging(true);
      const response = await ordersApi.getPackagingOptions();

      if (response.success && response.data) {
        const options = response.data;
        setPackagingOptions(options);

        // Find the first non-zero fee option (nylon) and select it by default
        const defaultOption = options.find(
          (opt: PackagingOption) => opt.fee > 0
        );
        if (defaultOption) {
          setSelectedPackaging(defaultOption.id);
        }
      }
    } catch (error) {
      console.error("Error fetching packaging options:", error);
      addToast({
        title: "Error",
        description: "Failed to load packaging options.",
        type: "error",
      });
    } finally {
      setLoadingPackaging(false);
    }
  }, [addToast]);

  // Fetch cart
  const fetchCart = useCallback(async () => {
    try {
      setLoading(true);
      const response = await ordersApi.getCart();

      if (response.success && response.data) {
        const cartItems = response.data.items || [];
        setCart(cartItems);

        if (cartItems.length === 0) {
          addToast({
            title: "Empty Cart",
            description: "Your cart is empty. Add items to proceed.",
            type: "error",
          });
          router.push("/cart");
          return;
        }
      } else {
        router.push("/cart");
        return;
      }
    } catch (error) {
      addToast({
        title: "Error",
        description: "Failed to load cart data.",
        type: "error",
      });
      router.push("/cart");
    } finally {
      setLoading(false);
    }
  }, [router, addToast]);
  // Add this state variable
  const [locationViolation, setLocationViolation] = useState<{
    hasViolation: boolean;
    message: string;
    subscriptionLocation: string;
    requestedLocation: string;
  } | null>(null);

  // Update the calculateTotals function to handle location violations
  const calculateTotals = useCallback(async () => {
    if (cart.length === 0 || !selectedLocation) return;

    try {
      setCalculatingTotals(true);
      setDiscountError(null);
      setLocationViolation(null); // Clear previous location violations

      const requestData = {
        delivery_location: selectedLocation,
        packaging_option_id: selectedPackaging || undefined,
        discount_code: discountApplied ? discountCode : undefined,
        use_subscription: useSubscription,
        phone_number: phoneNumber,
      };

      console.log("🔄 [Frontend] Calculate totals request:", requestData);

      const response = await ordersApi.calculateTotals(requestData);

      if (response.success && response.data) {
        setOrderTotals(response.data);
        setDiscountError(null);
        setLocationViolation(null); // Clear any previous violations
      } else if (response.violation) {
        // Handle location violation
        console.warn("❌ Location violation detected:", response.error);
        setLocationViolation({
          hasViolation: true,
          message: response.user_message || "Subscription location violation",
          subscriptionLocation: response.subscription_location || "unknown",
          requestedLocation: response.requested_location || selectedLocation,
        });

        // Force disable subscription usage for this location
        setUseSubscription(false);

        addToast({
          title: "Location Restriction",
          description:
            response.user_message ||
            "Your subscription is not valid for this location.",
          type: "error",
          duration: 5000, // Longer duration for important messages
        });
      } else if (response.discount_error) {
        // Backend rejected discount - clear it
        console.warn("❌ Discount validation failed:", response.error);
        setDiscountApplied(false);
        setDiscountCode("");
        setDiscountError(response.error);

        addToast({
          title: "Discount Invalid",
          description: response.error,
          type: "error",
        });
      }
    } catch (error: any) {
      console.error("Error calculating totals:", error);

      // Check if it's a discount-related error
      if (error.message && error.message.includes("discount")) {
        setDiscountApplied(false);
        setDiscountCode("");
        setDiscountError(error.message);
      }
    } finally {
      setCalculatingTotals(false);
    }
  }, [
    cart.length,
    selectedLocation,
    selectedPackaging,
    discountCode,
    discountApplied,
    useSubscription,
    phoneNumber,
    addToast,
  ]);

  // Validate discount code
  const handleValidateDiscount = async () => {
    if (!discountCode.trim()) {
      addToast({
        title: "Error",
        description: "Please enter a discount code.",
        type: "error",
      });
      return;
    }

    if (!selectedLocation) {
      addToast({
        title: "Error",
        description: "Please select a delivery location first.",
        type: "error",
      });
      return;
    }

    try {
      setValidatingDiscount(true);
      setDiscountError(null);

      // Calculate preliminary subtotal for validation
      const preliminarySubtotal = cart.reduce((sum, item) => {
        const unitPrice = parseFloat(String(item.unit_price)) || 0;
        const grindingFee = item.needs_grinding
          ? parseFloat(String(item.grinding_fee)) || 0
          : 0;
        return sum + (unitPrice + grindingFee) * item.quantity;
      }, 0);

      console.log("🎫 [Frontend] Validating discount:", {
        code: discountCode,
        location: selectedLocation,
        orderTotal: preliminarySubtotal,
      });

      // Send validation request with location and order total
      const response = await ordersApi.validateDiscountCode(discountCode, {
        delivery_location: selectedLocation,
        order_total: preliminarySubtotal,
      });

      if (response.success) {
        setDiscountApplied(true);
        setDiscountError(null);
        console.log("✅ [Frontend] Discount validated successfully");
        addToast({
          title: "Discount Applied!",
          description: `Discount code "${discountCode}" has been applied and will be deducted .`,
          type: "success",
        });
      }
    } catch (error: any) {
      console.error("❌ [Frontend] Discount validation error:", error);
      const errorMessage =
        error.message ||
        error.error ||
        "The discount code is invalid or expired.";
      setDiscountError(errorMessage);
      setDiscountApplied(false);
      addToast({
        title: "Invalid Code",
        description: errorMessage,
        type: "error",
      });
    } finally {
      setValidatingDiscount(false);
    }
  };

  const handleRemoveDiscount = () => {
    setDiscountCode("");
    setDiscountApplied(false);
    setDiscountError(null);
    addToast({
      title: "Discount Removed",
      description: "Discount has been removed from your order.",
      type: "success",
    });
  };

  // Reset address fields when location changes
  useEffect(() => {
    setSelectedArea("");
    setStreetAddress("");
    setLandmark("");
  }, [selectedLocation]);

  // Add to your existing useEffect that resets on location change
  useEffect(() => {
    setSelectedArea("");
    setStreetAddress("");
    setLandmark("");
    setLocationViolation(null); // Clear location violation when location changes
  }, [selectedLocation]);
  // Reset discount when location changes
  useEffect(() => {
    if (discountApplied) {
      setDiscountApplied(false);
      setDiscountCode("");
      setDiscountError(null);
      addToast({
        title: "Discount Reset",
        description:
          "Discount has been reset due to location change. Please reapply if needed.",
        type: "info",
      });
    }
  }, [selectedLocation]); // eslint-disable-line react-hooks/exhaustive-deps

  // Initialize data on mount
  useEffect(() => {
    fetchCart();
    fetchDeliveryLocations();
    fetchAllDeliveryPoints();
    fetchPackagingOptions();
  }, [
    fetchCart,
    fetchDeliveryLocations,
    fetchAllDeliveryPoints,
    fetchPackagingOptions,
  ]);

  // Recalculate totals when dependencies change
  useEffect(() => {
    if (cart.length > 0 && selectedLocation && selectedPackaging) {
      const timer = setTimeout(() => {
        calculateTotals();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [
    cart.length,
    selectedLocation,
    selectedPackaging,
    discountApplied,
    useSubscription,
    phoneNumber,
    calculateTotals,
  ]);

  // Format phone number
  const formatPhoneNumber = (value: string): string => {
    const cleaned = value.replace(/\D/g, "");
    if (cleaned.length <= 11) {
      return cleaned;
    }
    return cleaned.slice(0, 11);
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPhoneNumber(e.target.value);
    setPhoneNumber(formatted);
  };

  const validateForm = (): boolean => {
    const errors: string[] = [];

    if (!selectedLocation) errors.push("Please select a delivery location");
    if (!phoneNumber || phoneNumber.length < 10)
      errors.push("Please enter a valid phone number");
    if (!selectedPackaging) errors.push("Please select a packaging option");
    if (!deliveryDate) errors.push("Please select a delivery date");
    if (!timeSlot) errors.push("Please select a time slot");
    if (!selectedArea) errors.push("Please select your area/sub-location");
    if (!streetAddress.trim())
      errors.push("Please enter your street address and house number");

    // Check if "No Packaging" is selected
    const selectedOption = packagingOptions.find(
      (opt) => opt.id === selectedPackaging
    );
    if (
      selectedOption &&
      (selectedOption.name.toLowerCase().includes("no packaging") ||
        selectedOption.fee === 0)
    ) {
      errors.push("Please select a valid packaging option (Nylon or Carton)");
    }

    // Show location violation as a warning but allow proceeding
    if (locationViolation) {
      addToast({
        title: "Location Notice",
        description:
          "Your subscription is not valid for this location. You can still proceed with regular pricing.",
        type: "warning",
        duration: 4000,
      });
      // Don't block form submission for location violations
    }

    if (errors.length > 0) {
      addToast({
        title: "Missing Information",
        description: errors[0],
        type: "error",
      });
      return false;
    }

    return true;
  };

  const handleProceedToPayment = async () => {
    if (!validateForm()) return;

    setSubmitting(true);

    try {
      console.log("[Checkout] Initializing payment...");

      const fullAddress = generateFullAddress();

      const response = await ordersApi.initializePayment({
        delivery_date: deliveryDate,
        delivery_address: fullAddress, // Use the generated full address
        delivery_location: selectedLocation,
        delivery_notes: specialInstructions,
        packaging_option_id: selectedPackaging,
        discount_code: discountApplied ? discountCode : undefined,
        use_subscription: useSubscription,
        phone_number: phoneNumber,
      });

      if (response.success && response.data) {
        addToast({
          title: "Order Created Successfully!",
          description: "Redirecting to payment...",
          type: "success",
        });

        setTimeout(() => {
          window.location.href = response.data.authorization_url;
        }, 1000);
      } else {
        throw new Error(
          response.message || response.error || "Failed to initialize payment"
        );
      }
    } catch (error: any) {
      console.error("Payment initialization error:", error);
      addToast({
        title: "Order Failed",
        description:
          error.message || "Failed to create your order. Please try again.",
        type: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const selectedLocationData = useMemo(
    () => deliveryLocations.find((loc) => loc.slug === selectedLocation),
    [deliveryLocations, selectedLocation]
  );

  // Check if packaging option is "No Packaging"
  const isNoPackagingSelected = useMemo(() => {
    const selectedOption = packagingOptions.find(
      (opt) => opt.id === selectedPackaging
    );
    return (
      selectedOption &&
      (selectedOption.name.toLowerCase().includes("no packaging") ||
        selectedOption.fee === 0)
    );
  }, [selectedPackaging, packagingOptions]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <DashboardNavbar
          selectedLocation={selectedLocation}
          cartItemCount={0}
        />
        <div className="max-w-7xl mx-auto px-4 py-6 sm:py-8">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-200 rounded w-1/4"></div>
            <div className="h-64 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <DashboardNavbar
        selectedLocation={selectedLocation}
        cartItemCount={cart.length}
      />

      <div className="max-w-7xl mx-auto px-4 py-6 sm:py-8">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">
            Checkout
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Complete your order details
          </p>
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
                        <h3 className="font-semibold text-purple-900 text-sm sm:text-base">
                          Use Subscription Benefits
                        </h3>
                        <p className="text-xs sm:text-sm text-purple-700 mt-1">
                          {orderTotals.available_slots} slot
                          {orderTotals.available_slots !== 1 ? "s" : ""}{" "}
                          available
                          {useSubscription && orderTotals.slots_to_use > 0 && (
                            <span className="block mt-1 text-purple-600 font-medium">
                              Save ₦
                              {orderTotals.subscription_savings.toLocaleString()}{" "}
                              on this order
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
                      <span>
                        You're paying for delivery & packaging. Toggle on to get
                        them FREE with your subscription.
                      </span>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {locationViolation && (
              <Card className="border-red-300 bg-red-50">
                <CardContent className="pt-4 sm:pt-6">
                  <div className="flex items-start space-x-3">
                    <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-red-900 text-sm sm:text-base">
                        Location Restriction
                      </h3>
                      <p className="text-xs sm:text-sm text-red-700 mt-1">
                        {locationViolation.message}
                      </p>
                      <div className="mt-2 p-2 bg-red-100 border border-red-200 rounded text-xs text-red-800">
                        <p>
                          <strong>Your Subscription:</strong>{" "}
                          {locationViolation.subscriptionLocation}
                        </p>
                        <p>
                          <strong>Delivery Location:</strong>{" "}
                          {locationViolation.requestedLocation}
                        </p>
                      </div>
                      <p className="text-xs text-red-600 mt-2">
                        You can still proceed with this order, but subscription
                        benefits will not be applied.
                      </p>
                    </div>
                  </div>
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
                      <h3 className="font-semibold text-blue-900 text-sm sm:text-base">
                        Subscription Benefits Applied
                      </h3>
                      <p className="text-xs sm:text-sm text-blue-700 mt-1">
                        Using {orderTotals.slots_to_use} of{" "}
                        {orderTotals.available_slots} available slots
                      </p>
                      <p className="text-xs text-blue-600 mt-2">
                        You pay for products & grinding, but delivery and
                        packaging are FREE!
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
                  <Label htmlFor="phone" className="text-sm sm:text-base">
                    Phone Number *
                  </Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="08012345678"
                    value={phoneNumber}
                    onChange={handlePhoneChange}
                    maxLength={11}
                    className="text-base"
                  />
                  <p className="text-xs text-muted-foreground">
                    We'll use this to contact you about your delivery
                  </p>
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
                  <Label htmlFor="location" className="text-sm sm:text-base">
                    Location *
                  </Label>
                  <Select
                    value={selectedLocation}
                    onValueChange={setSelectedLocation}
                  >
                    <SelectTrigger className="text-base">
                      <SelectValue placeholder="Choose your location" />
                    </SelectTrigger>
                    <SelectContent>
                      {deliveryLocations.map((location) => (
                        <SelectItem key={location.id} value={location.slug}>
                          <div>
                            <div className="font-medium">{location.name}</div>
                            <div className="text-xs text-muted-foreground">
                              {location.delivery_points_count} pickup points
                              available
                            </div>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedLocationData && (
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded text-xs sm:text-sm">
                    <p className="text-blue-900 font-medium">
                      {selectedLocationData.name}
                    </p>
                    <p className="text-blue-700 text-xs mt-1">
                      Heavy items: ₦
                      {selectedLocationData.delivery_fee_heavy.toLocaleString()}{" "}
                      • Light items: ₦
                      {selectedLocationData.delivery_fee_light.toLocaleString()}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
            {/* Enhanced Delivery Address */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2 text-base sm:text-lg">
                  <Package className="h-5 w-5" />
                  <span>Delivery Address</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <RadioGroup
                  value={deliveryType}
                  onValueChange={(value: "home" | "pickup") =>
                    setDeliveryType(value)
                  }
                >
                  {/* Home Delivery - Active */}
                  <div className="flex items-center space-x-2 p-3 border-2 border-primary rounded-lg bg-white">
                    <RadioGroupItem value="home" id="home" />
                    <Label
                      htmlFor="home"
                      className="flex-1 cursor-pointer flex items-center text-sm sm:text-base"
                    >
                      <Home className="h-4 w-4 mr-2 flex-shrink-0" />
                      <span className="font-medium">Home Delivery</span>
                    </Label>
                  </div>

                  {/* Pickup Point - Visible but disabled */}
                  <div className="relative">
                    <div className="flex items-center space-x-2 p-3 border rounded-lg bg-gray-50 opacity-60">
                      <RadioGroupItem value="pickup" id="pickup" disabled />
                      <Label
                        htmlFor="pickup"
                        className="flex-1 flex items-center text-sm sm:text-base cursor-not-allowed"
                      >
                        <Package className="h-4 w-4 mr-2 flex-shrink-0" />
                        <span>Pickup Point</span>
                      </Label>
                      <span className="bg-orange-500 text-white px-2 py-0.5 rounded-full text-xs font-semibold">
                        Coming Soon
                      </span>
                    </div>
                  </div>
                </RadioGroup>

                {/* Enhanced Address System */}
                <div className="space-y-3 pt-2">
                  <Label className="text-sm sm:text-base">
                    Delivery Address *
                  </Label>

                  {/* Area/Sub-location Selection */}
                  <div className="space-y-2">
                    <Label htmlFor="area" className="text-sm">
                      Area / Sub-location *
                    </Label>
                    <Select
                      value={selectedArea}
                      onValueChange={setSelectedArea}
                    >
                      <SelectTrigger className="text-base">
                        <SelectValue
                          placeholder={`Select area in ${
                            selectedLocationData?.name || "your location"
                          }`}
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {getLocationAreas(selectedLocation).map((area) => (
                          <SelectItem key={area.id} value={area.id}>
                            <div>
                              <div className="font-medium">{area.name}</div>
                              <div className="text-xs text-muted-foreground">
                                {area.description}
                              </div>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Street Address */}
                  <div className="space-y-2">
                    <Label htmlFor="street" className="text-sm">
                      Street Name & House Number *
                    </Label>
                    <Input
                      id="street"
                      placeholder="e.g., 25 Herbert Macaulay Way, House 15B"
                      value={streetAddress}
                      onChange={(e) => setStreetAddress(e.target.value)}
                      className="text-base"
                    />
                    <p className="text-xs text-muted-foreground">
                      Include street name, house number, building name, or
                      apartment number
                    </p>
                  </div>

                  {/* Landmark (Optional) */}
                  <div className="space-y-2">
                    <Label htmlFor="landmark" className="text-sm">
                      Nearest Landmark (Optional)
                    </Label>
                    <Input
                      id="landmark"
                      placeholder="e.g., Opposite UNILAG main gate, Near Tejuosho Market"
                      value={landmark}
                      onChange={(e) => setLandmark(e.target.value)}
                      className="text-base"
                    />
                    <p className="text-xs text-muted-foreground">
                      Helps our delivery driver find your location faster
                    </p>
                  </div>

                  {/* Auto-generated Full Address Preview */}
                  {(selectedArea || streetAddress) && (
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <p className="text-xs text-blue-600 font-medium mb-1">
                        Delivery Address Preview:
                      </p>
                      <p className="text-sm text-blue-800">
                        {generateFullAddress()}
                      </p>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="special-instructions"
                    className="text-sm sm:text-base"
                  >
                    Special Instructions (Optional)
                  </Label>
                  <Textarea
                    id="special-instructions"
                    placeholder="Any special delivery instructions (e.g., gate code, security instructions, call before delivery)"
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
                  <Label
                    htmlFor="delivery-date"
                    className="text-sm sm:text-base"
                  >
                    Delivery Date *
                  </Label>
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
                  <Label htmlFor="time-slot" className="text-sm sm:text-base">
                    Time Slot *
                  </Label>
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
                    <span>
                      Packaging Option *{" "}
                      <span className="text-sm font-normal text-muted-foreground">
                        (Required)
                      </span>
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {loadingPackaging ? (
                    <div className="animate-pulse h-20 bg-gray-200 rounded"></div>
                  ) : (
                    <>
                      <RadioGroup
                        value={selectedPackaging}
                        onValueChange={setSelectedPackaging}
                      >
                        {organizedPackagingOptions.map((option) => {
                          const isNoPackaging =
                            option.name
                              .toLowerCase()
                              .includes("no packaging") || option.fee === 0;
                          const isDisabled = isNoPackaging;

                          return (
                            <div
                              key={option.id}
                              className={`flex items-start space-x-2 p-3 border rounded-lg transition-colors ${
                                isDisabled
                                  ? "bg-gray-50 opacity-50 cursor-not-allowed"
                                  : selectedPackaging === option.id
                                  ? "border-primary bg-primary/5 hover:bg-primary/10 cursor-pointer"
                                  : "hover:bg-gray-50 cursor-pointer"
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
                                className={`flex-1 ${
                                  isDisabled
                                    ? "cursor-not-allowed"
                                    : "cursor-pointer"
                                }`}
                              >
                                <div className="font-medium text-sm sm:text-base flex items-center gap-2">
                                  {option.name}
                                  {isDisabled && (
                                    <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-normal">
                                      Not Available
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs sm:text-sm text-muted-foreground mt-1">
                                  {option.description}
                                </div>
                                <div
                                  className={`text-sm font-medium mt-1 ${
                                    isDisabled
                                      ? "text-gray-400"
                                      : "text-blue-600"
                                  }`}
                                >
                                  {option.fee === 0
                                    ? "Free"
                                    : `₦${option.fee.toLocaleString()}`}
                                </div>
                              </Label>
                            </div>
                          );
                        })}
                      </RadioGroup>

                      {isNoPackagingSelected && (
                        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800 flex items-start space-x-2">
                          <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                          <span>
                            Please select a valid packaging option (Nylon or
                            Carton) to proceed.
                          </span>
                        </div>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            )}
            {/* Discount Code - ENHANCED */}
            <Card className={discountError ? "border-red-300" : ""}>
              <CardHeader>
                <CardTitle className="text-base sm:text-lg">
                  Discount Code (Optional)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {!discountApplied ? (
                  <>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <Input
                        placeholder="Enter discount code"
                        value={discountCode}
                        onChange={(e) => {
                          setDiscountCode(e.target.value.toUpperCase());
                          setDiscountError(null); // Clear error on input
                        }}
                        disabled={validatingDiscount || !selectedLocation}
                        className={`text-base ${
                          discountError ? "border-red-300" : ""
                        }`}
                      />
                      <Button
                        onClick={handleValidateDiscount}
                        variant="outline"
                        disabled={
                          validatingDiscount ||
                          !discountCode.trim() ||
                          !selectedLocation
                        }
                        className="w-full sm:w-auto whitespace-nowrap"
                      >
                        {validatingDiscount ? "Validating..." : "Apply"}
                      </Button>
                    </div>

                    {/* Discount Error Message */}
                    {discountError && (
                      <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800 flex items-start space-x-2">
                        <XCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                        <div className="flex-1">
                          <p className="font-medium">
                            Discount code cannot be applied
                          </p>
                          <p className="text-xs mt-1">{discountError}</p>
                        </div>
                      </div>
                    )}

                    {/* Location reminder */}
                    {!selectedLocation && (
                      <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800 flex items-start space-x-2">
                        <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                        <span>
                          Please select a delivery location before applying
                          discount codes.
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex justify-between items-center p-3 bg-green-50 border border-green-200 rounded-lg">
                    <div>
                      <p className="font-medium text-green-800 text-sm sm:text-base">
                        Code: {discountCode}
                      </p>
                      <p className="text-xs sm:text-sm text-green-600">
                        Discount: ₦
                        {orderTotals?.discount_amount?.toLocaleString() || 0}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleRemoveDiscount}
                      className="text-red-600"
                    >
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
                <p className="text-xs text-muted-foreground mt-1">
                  Scroll down to view order summary
                </p>
              </div>
            </div>
          </div>

          {/* Order Summary - Sticky on Desktop */}
          <div className="space-y-4 sm:space-y-6">
            {/* Desktop scroll indicator */}
            <div className="hidden lg:flex justify-center items-center animate-bounce mb-2">
              <div className="text-center">
                <ChevronDown className="h-5 w-5 mx-auto text-primary" />
                <p className="text-xs text-muted-foreground mt-1">
                  More info below
                </p>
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
                        <div
                          key={item.id}
                          className="flex justify-between text-xs sm:text-sm gap-2"
                        >
                          <span className="flex-1 pr-2 line-clamp-2">
                            {item.product_name} ({item.pen_size_name}) ×{" "}
                            {item.quantity}
                          </span>
                          <span className="font-medium whitespace-nowrap">
                            ₦{item.subtotal.toLocaleString()}
                          </span>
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

                        {orderTotals.uses_subscription &&
                          orderTotals.subscription_savings > 0 && (
                            <div className="flex justify-between text-green-600 font-medium text-sm sm:text-base">
                              <span>Subscription Savings</span>
                              <span>
                                -₦
                                {orderTotals.subscription_savings.toLocaleString()}
                              </span>
                            </div>
                          )}

                        {orderTotals.grinding_fee > 0 && (
                          <div className="flex justify-between text-xs sm:text-sm">
                            <span>Grinding Fee</span>
                            <span>
                              ₦{orderTotals.grinding_fee.toLocaleString()}
                            </span>
                          </div>
                        )}

                        {orderTotals.packaging_fee > 0 && (
                          <div className="flex justify-between text-xs sm:text-sm">
                            <span>Packaging Fee</span>
                            <span>
                              ₦{orderTotals.packaging_fee.toLocaleString()}
                            </span>
                          </div>
                        )}

                        <div className="flex justify-between text-xs sm:text-sm">
                          <span>Delivery Fee</span>
                          <span>
                            {orderTotals.logistics_fee === 0 ? (
                              <span className="text-green-600 font-medium">
                                FREE
                              </span>
                            ) : (
                              `₦${orderTotals.logistics_fee.toLocaleString()}`
                            )}
                          </span>
                        </div>
                        {/* Enhanced Discount Display */}
                        {(orderTotals?.discount_amount > 0 ||
                          discountApplied) && (
                          <>
                            <div className="flex justify-between text-green-600 text-xs sm:text-sm">
                              <span className="flex items-center gap-1">
                                <Gift className="h-3 w-3" />
                                Promo Discount{" "}
                                {discountCode && `(${discountCode})`}
                              </span>
                              <span className="font-medium">
                                -₦
                                {(
                                  orderTotals?.discount_amount || 0
                                ).toLocaleString()}
                              </span>
                            </div>

                            {/* Show original vs discounted amount */}
                            {orderTotals && orderTotals.discount_amount > 0 && (
                              <div className="flex justify-between text-xs text-muted-foreground">
                                <span>Original Amount</span>
                                <span className="line-through">
                                  ₦
                                  {(
                                    orderTotals.grand_total +
                                    orderTotals.discount_amount
                                  ).toLocaleString()}
                                </span>
                              </div>
                            )}
                          </>
                        )}

                        {orderTotals.vat_amount > 0 && (
                          <div className="flex justify-between text-xs sm:text-sm">
                            <span>VAT (7.5%)</span>
                            <span>
                              ₦{orderTotals.vat_amount.toLocaleString()}
                            </span>
                          </div>
                        )}

                        <Separator />

                        <div className="flex justify-between font-semibold text-base sm:text-lg">
                          <span>Total Amount</span>
                          <span>
                            ₦{orderTotals.grand_total.toLocaleString()}
                          </span>
                        </div>
                      </>
                    )}
                    <Button
                      onClick={handleProceedToPayment}
                      className="w-full h-11 sm:h-12 text-sm sm:text-base font-semibold"
                      disabled={
                        submitting ||
                        calculatingTotals ||
                        !selectedLocation ||
                        !selectedPackaging ||
                        isNoPackagingSelected
                      }
                    >
                      <CreditCard className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
                      {submitting
                        ? "Processing..."
                        : locationViolation
                        ? `Pay ₦${
                            orderTotals?.grand_total.toLocaleString() || 0
                          } (No Subscription)`
                        : `Pay ₦${
                            orderTotals?.grand_total.toLocaleString() || 0
                          }`}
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
            {orderTotals?.has_subscription && !locationViolation && (
              <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-blue-50">
                <CardContent className="pt-4 sm:pt-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start space-x-3 flex-1 min-w-0">
                      <Sparkles className="h-5 w-5 text-purple-600 mt-0.5 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-purple-900 text-sm sm:text-base">
                          Use Subscription Benefits
                        </h3>
                        <p className="text-xs sm:text-sm text-purple-700 mt-1">
                          {orderTotals.available_slots} slot
                          {orderTotals.available_slots !== 1 ? "s" : ""}{" "}
                          available
                          {useSubscription && orderTotals.slots_to_use > 0 && (
                            <span className="block mt-1 text-purple-600 font-medium">
                              Save ₦
                              {orderTotals.subscription_savings.toLocaleString()}{" "}
                              on this order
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
                      <span>
                        You're paying for delivery & packaging. Toggle on to get
                        them FREE with your subscription.
                      </span>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
      <ToastContainer toasts={toasts} onClose={removeToast} />

      <style jsx global>{`
        @keyframes bounce {
          0%,
          100% {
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
  );
}
