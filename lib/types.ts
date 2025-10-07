// TypeScript types based on backend responses

export interface User {
  id: string
  email: string
  first_name: string
  last_name: string
  phone_number?: string
  location?: string
  created_at: string
  updated_at: string
}

export interface Package {
  id: string
  name: string
  display_name: string
  slots: number
  max_quantity_per_item: number
  description: string
  price: number
  location: string
  is_active: boolean
}

export interface UserSubscription {
  id: string
  user_id: string
  package_id: string
  location: string
  status: "active" | "expired" | "cancelled"
  price_paid: number
  starts_at: string
  expires_at: string
  payment_reference: string
  auto_renew: boolean
  slots_used: number
  packages: Package
}

export interface PenSize {
  id: string
  product_id: string
  pen_count: number
  kg_equivalent: number
  price: number
  grinding_fee: number
  is_available: boolean
}

export interface Product {
  id: string
  name: string
  slug: string
  short_description: string
  long_description?: string
  main_image_url: string
  additional_images?: string[]
  base_price: number
  stock_quantity: number
  availability_status: "available" | "out_of_stock" | "pre_order"
  is_heavy: boolean
  supports_grinding: boolean
  featured: boolean
  active: boolean
  categories?: {
    name: string
    slug: string
  }
  subcategories?: {
    name: string
    slug: string
  }
  available_pen_sizes: PenSize[]
  min_price?: number
  max_price?: number
  price_range?: string
}

export interface CartItem {
  id: string
  user_id: string
  product_id: string
  pen_size_id: string
  quantity: number
  needs_grinding: boolean
  unit_price: number
  grinding_fee: number
  subtotal: number
  products: Product
  product_pen_sizes: PenSize
}

export interface DeliveryLocation {
  id: string
  name: string
  slug: string
  description?: string
  is_active: boolean
}

export interface DeliveryPoint {
  id: string
  location: string
  point_name: string
  address: string
  landmark?: string
  is_active: boolean
}

export interface Order {
  id: string
  user_id: string
  order_number: string
  status: "pending" | "confirmed" | "processing" | "delivered" | "cancelled"
  subtotal: number
  delivery_fee: number
  packaging_fee: number
  discount_amount: number
  total_amount: number
  delivery_location: string
  delivery_point: string
  delivery_date: string
  payment_reference: string
  payment_status: "pending" | "completed" | "failed"
  created_at: string
}

export interface OrderWindow {
  is_open: boolean
  next_delivery: string
  delivery_dates: string[]
}

export interface PaymentInitialization {
  authorization_url: string
  reference: string
  amount: number
}
