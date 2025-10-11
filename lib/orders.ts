// lib/orders.ts - TypeScript strict with correct backend endpoints

import { apiClient, type ApiResponse } from "./clients"
import type { CartItem, DeliveryLocation, DeliveryPoint, Order, OrderWindow } from "./types"

// Request/Response Types
interface AddToCartRequest {
  product_id: string
  pen_size_id: string
  quantity: number
  needs_grinding?: boolean
}

interface AddToCartResponse {
  cart_item: {
    id: string
    cart_id: string
    product_id: string
    pen_size_id: string
    quantity: number
    needs_grinding: boolean
    created_at: string
    updated_at: string
    products: {
      id: string
      name: string
      is_heavy: boolean
      supports_grinding: boolean
    }
    product_pen_sizes: {
      id: string
      pen_count: number
      kg_equivalent: number
      price: number
      grinding_fee: number
      is_available: boolean
    }
  }
}

interface CartResponse {
  cart: {
    id: string
    created_at: string
    updated_at: string
  } | null
  items: Array<{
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
  }>
  summary: {
    item_count: number
    total_quantity: number
    subtotal: number
  }
}

interface CartCountResponse {
  count: number
  total_items: number
}

interface UpdateCartItemRequest {
  quantity: number
}

interface CalculateTotalsRequest {
  delivery_location?: string
  delivery_point_id?: string
  packaging_option_id?: string
  discount_code?: string
}

interface CalculateTotalsResponse {
  subtotal: number
  grinding_fee: number
  packaging_fee: number
  logistics_fee: number
  discount_amount: number
  vat_amount: number
  grand_total: number
   success: boolean;
  error?: string;
  user_message?: string;
  violation?: boolean;
  has_subscription?: boolean;
  subscription_location?: string;
  requested_location?: string;
  order_items: any[]
  uses_subscription: boolean
  available_slots: number
  slots_to_use: number
  subscription_id: string | null
}

interface InitializePaymentRequest {
  delivery_date: string
  delivery_address?: string
  delivery_location: string
  delivery_point_id: string
  delivery_notes?: string
  packaging_option_id?: string
  discount_code?: string
}

interface InitializePaymentResponse {
  authorization_url: string
  reference: string
  amount: number
  order_summary: CalculateTotalsResponse
}

interface VerifyPaymentRequest {
  reference: string
}

interface PackagingOption {
  id: string
  name: string
  description: string
  fee: number
  active: boolean
  created_at: string
  updated_at: string
}

interface DiscountValidationResponse {
  id: string
  code: string
  discount_type: 'percentage' | 'fixed'
  discount_value: number
  active: boolean
  valid_until: string
}

export const ordersApi = {
  // ORDER WINDOW - GET /orders/window/status
  getOrderWindowStatus: async (): Promise<ApiResponse<OrderWindow>> => {
    console.log("📅 [Orders API] Fetching order window status")
    return apiClient.get<OrderWindow>("/orders/window/status")
  },

  // CART - POST /orders/cart/add
  addToCart: async (data: AddToCartRequest): Promise<ApiResponse<AddToCartResponse>> => {
    console.log("🛒 [Orders API] Adding to cart:", data)
    const response = await apiClient.post<AddToCartResponse>("/orders/cart/add", data)

    if (response.success) {
      console.log("✅ [Orders API] Add to cart successful")
    } else {
      console.error("❌ [Orders API] Add to cart failed:", response.error)
    }

    return response
  },

  // CART - GET /orders/cart
  getCart: async (): Promise<ApiResponse<CartResponse>> => {
    console.log("🛒 [Orders API] Fetching cart")
    const response = await apiClient.get<CartResponse>("/orders/cart")

    if (!response.success && response.error?.includes("404")) {
      console.log("📭 [Orders API] Cart is empty or doesn't exist")
      return {
        success: true,
        data: {
          cart: null,
          items: [],
          summary: { item_count: 0, total_quantity: 0, subtotal: 0 },
        },
      }
    }

    if (response.success) {
      console.log("✅ [Orders API] Cart fetched:", response.data?.items?.length || 0, "items")
    }

    return response
  },

  // CART COUNT - GET /orders/cart/count
  getCartCount: async (): Promise<ApiResponse<CartCountResponse>> => {
    console.log("🔢 [Orders API] Fetching cart count")
    const response = await apiClient.get<CartCountResponse>("/orders/cart/count")

    if (!response.success) {
      console.log("📭 [Orders API] Cart count unavailable, returning 0")
      return {
        success: true,
        data: { count: 0, total_items: 0 },
      }
    }

    return response
  },

  // UPDATE CART ITEM - PUT /orders/cart/item/:itemId (singular!)
  updateCartItem: async (
    itemId: string,
    data: UpdateCartItemRequest
  ): Promise<ApiResponse<CartItem>> => {
    console.log("🔄 [Orders API] Updating cart item:", itemId, data)
    return apiClient.put<CartItem>(`/orders/cart/items/${itemId}`, data)
  },

  // REMOVE CART ITEM - DELETE /orders/cart/item/:itemId (singular!)
  removeCartItem: async (itemId: string): Promise<ApiResponse<void>> => {
    console.log("🗑️ [Orders API] Removing cart item:", itemId)
    return apiClient.delete<void>(`/orders/cart/items/${itemId}`)
  },

  // CLEAR CART - DELETE /orders/cart/clear
  clearCart: async (): Promise<ApiResponse<void>> => {
    console.log("🧹 [Orders API] Clearing cart")
    return apiClient.delete<void>("/orders/cart/clear")
  },

  // CALCULATE TOTALS - POST /orders/calculate-totals
  calculateTotals: async (
    data: CalculateTotalsRequest
  ): Promise<ApiResponse<CalculateTotalsResponse>> => {
    console.log("💰 [Orders API] Calculating totals:", data)
    return apiClient.post<CalculateTotalsResponse>("/orders/calculate-totals", data)
  },

  // PACKAGING OPTIONS - GET /orders/packaging-options
  getPackagingOptions: async (): Promise<ApiResponse<PackagingOption[]>> => {
    console.log("📦 [Orders API] Fetching packaging options")
    return apiClient.get<PackagingOption[]>("/orders/packaging-options")
  },

  // VALIDATE DISCOUNT - POST /orders/discount/validate
  validateDiscountCode: async (code: string): Promise<ApiResponse<DiscountValidationResponse>> => {
    console.log("🎟️ [Orders API] Validating discount code:", code)
    return apiClient.post<DiscountValidationResponse>("/orders/discount/validate", { code })
  },

  // DELIVERY LOCATIONS - GET /orders/delivery-locations
  getDeliveryLocations: async (): Promise<ApiResponse<DeliveryLocation[]>> => {
    console.log("📍 [Orders API] Fetching delivery locations")
    return apiClient.get<DeliveryLocation[]>("/orders/delivery-locations")
  },

  // DELIVERY LOCATION BY SLUG - GET /orders/delivery-locations/:slug
  getDeliveryLocationBySlug: async (slug: string): Promise<ApiResponse<DeliveryLocation>> => {
    console.log("📍 [Orders API] Fetching delivery location:", slug)
    return apiClient.get<DeliveryLocation>(`/orders/delivery-locations/${slug}`)
  },

  // DELIVERY POINTS - GET /orders/delivery-points
  getDeliveryPoints: async (): Promise<ApiResponse<DeliveryPoint[]>> => {
    console.log("📍 [Orders API] Fetching all delivery points")
    return apiClient.get<DeliveryPoint[]>("/orders/delivery-points")
  },

  // DELIVERY POINTS BY LOCATION - GET /orders/delivery-points/location/:location
  getDeliveryPointsByLocation: async (location: string): Promise<ApiResponse<DeliveryPoint[]>> => {
    console.log("📍 [Orders API] Fetching delivery points for location:", location)
    return apiClient.get<DeliveryPoint[]>(`/orders/delivery-points/location/${location}`)
  },

  // INITIALIZE PAYMENT - POST /orders/payment/initialize
  initializePayment: async (
    data: InitializePaymentRequest
  ): Promise<ApiResponse<InitializePaymentResponse>> => {
    console.log("💳 [Orders API] Initializing payment:", data)
    return apiClient.post<InitializePaymentResponse>("/orders/payment/initialize", data)
  },

  // VERIFY PAYMENT - POST /orders/payment/verify
  verifyPayment: async (reference: string): Promise<ApiResponse<Order>> => {
    console.log("✅ [Orders API] Verifying payment:", reference)
    return apiClient.post<Order>("/orders/payment/verify", { reference })
  },

  // USER ORDERS - GET /orders/my-orders
  getUserOrders: async (): Promise<ApiResponse<Order[]>> => {
    console.log("📋 [Orders API] Fetching user orders")
    return apiClient.get<Order[]>("/orders/my-orders")
  },
}

// Export types for use in components
export type {
  AddToCartRequest,
  AddToCartResponse,
  CartResponse,
  CartCountResponse,
  UpdateCartItemRequest,
  CalculateTotalsRequest,
  CalculateTotalsResponse,
  InitializePaymentRequest,
  InitializePaymentResponse,
  VerifyPaymentRequest,
  PackagingOption,
  DiscountValidationResponse,
}