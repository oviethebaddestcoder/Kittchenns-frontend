"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { DashboardNavbar } from "@/components/dashboard-navbar"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { useToast } from "@/hooks/use-toast"
import {
  Search,
  Package,
  Calendar,
  MapPin,
  CreditCard,
  Eye,
  RefreshCw,
  Clock,
  CheckCircle,
  Truck,
  XCircle,
  ShoppingCart,
} from "lucide-react"

// Your existing interfaces match the payload perfectly
interface OrderItem {
  id: string
  product_id: string
  product_name: string
  purchase_option_id: string | null
  option_name: string | null
  quantity: number
  unit_price: number
  grinding_fee: number
  needs_grinding: boolean
  subtotal: number
  is_heavy: boolean
  category_type: string | null
  substitution_notes?: string | null
  substituted_product_id?: string | null
}

interface Order {
  id: string
  order_number: string
  user_id: string
  subscription_id: string | null
  grand_total: number
  delivery_fee: number
  packaging_fee: number
  status: "pending" | "confirmed" | "out_for_delivery" | "delivered" | "cancelled"
  delivery_date: string
  delivery_location: string | null
  delivery_point_id: string | null
  delivery_address: string | null
  delivery_notes: string | null
  packaging_option_id: string | null
  discount_code: string | null
  payment_status: "paid" | "pending" | "failed"
  payment_reference: string
  payment_method: string
  created_at: string
  updated_at: string
  order_items: OrderItem[]
  order_type: string
  phone_number: string | null
  grinding_fee: number
  logistics_fee: number
  discount_amount: number
  vat_amount: number
  subtotal: number | null
}

const statusConfig = {
  pending: { color: "bg-yellow-500", textColor: "text-yellow-700", bgColor: "bg-yellow-50", icon: Clock },
  confirmed: { color: "bg-blue-500", textColor: "text-blue-700", bgColor: "bg-blue-50", icon: CheckCircle },
  out_for_delivery: { color: "bg-orange-500", textColor: "text-orange-700", bgColor: "bg-orange-50", icon: Truck },
  delivered: { color: "bg-green-500", textColor: "text-green-700", bgColor: "bg-green-50", icon: CheckCircle },
  cancelled: { color: "bg-red-500", textColor: "text-red-700", bgColor: "bg-red-50", icon: XCircle },
}

const filterTabs = [
  { key: "all", label: "All Orders" },
  { key: "pending", label: "Pending" },
  { key: "confirmed", label: "Confirmed" },
  { key: "out_for_delivery", label: "Out for Delivery" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
]

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [filteredOrders, setFilteredOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedStatus, setSelectedStatus] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedLocation] = useState("Yaba")
  const { toast } = useToast()
  const router = useRouter()

  const fetchOrders = async () => {
    try {
      setLoading(true)
      console.log("📦 [Orders Page] Fetching orders from backend...")

      const token = localStorage.getItem("auth_token")
      if (!token) {
        console.error("❌ [Orders Page] No auth token found")
        toast({
          title: "Authentication Required",
          description: "Please login to view your orders",
          variant: "destructive",
        })
        router.push("/login")
        return
      }

      const url = `${process.env.NEXT_PUBLIC_API_BASE_URL}/orders/my-orders`
      console.log("🌐 [Orders Page] Fetching from:", url)

      const response = await fetch(url, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "Accept": "application/json",
          "ngrok-skip-browser-warning": "true", // Add this for ngrok
        },
      })

      console.log("📡 [Orders Page] Response status:", response.status)

      // Check if response is HTML (ngrok error)
      const responseText = await response.text()
      
      if (responseText.trim().startsWith('<!DOCTYPE html>') || responseText.includes('ngrok')) {
        console.error("❌ [Orders Page] Ngrok security page detected")
        throw new Error("API request blocked by security. Please check your backend URL.")
      }

      // Parse the JSON response
      let data;
      try {
        data = JSON.parse(responseText)
      } catch (parseError) {
        console.error("❌ [Orders Page] Failed to parse JSON:", responseText)
        throw new Error("Invalid response from server")
      }

      console.log("✅ [Orders Page] Orders data received:", data)

      if (data.success) {
        const ordersData = data.data || []
        setOrders(ordersData)
        setFilteredOrders(ordersData)
        console.log(`✅ [Orders Page] Loaded ${ordersData.length} orders`)
        
        if (ordersData.length === 0) {
          toast({
            title: "No orders found",
            description: "You haven't placed any orders yet.",
          })
        }
      } else {
        throw new Error(data.message || "Failed to fetch orders")
      }
    } catch (error: any) {
      console.error("❌ [Orders Page] Error fetching orders:", error)
      
      // More specific error messages
      let errorMessage = error.message || "Failed to load orders. Please try again."
      
      if (error.message.includes("ngrok") || error.message.includes("security")) {
        errorMessage = "Unable to connect to the server. Please check your internet connection and try again."
      } else if (error.message.includes("JSON") || error.message.includes("parse")) {
        errorMessage = "Server returned an invalid response. Please try again later."
      }

      toast({
        title: "Error Loading Orders",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [])

  useEffect(() => {
    let filtered = [...orders]

    // Filter by status
    if (selectedStatus !== "all") {
      filtered = filtered.filter((order) => order.status === selectedStatus)
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(
        (order) =>
          order.order_number.toLowerCase().includes(query) ||
          order.order_items.some((item) => 
            item.product_name.toLowerCase().includes(query)
          )
      )
    }

    setFilteredOrders(filtered)
  }, [selectedStatus, searchQuery, orders])

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const getItemCount = (items: OrderItem[]) => {
    return items.reduce((total, item) => total + item.quantity, 0)
  }

  const handleViewDetails = (orderId: string) => {
    router.push(`/orders/${orderId}`)
  }

  const handleReorder = async (order: Order) => {
    try {
      const token = localStorage.getItem("auth_token")
      if (!token) {
        toast({
          title: "Authentication Required",
          description: "Please login to reorder",
          variant: "destructive",
        })
        return
      }

      // Check if order window is open with ngrok header
      const windowResponse = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/orders/window/status`, {
        headers: { 
          Authorization: `Bearer ${token}`,
          "ngrok-skip-browser-warning": "true"
        },
      })
      
      if (windowResponse.ok) {
        const windowData = await windowResponse.json()
        if (!windowData.data?.is_order_window_open) {
          toast({
            title: "Order Window Closed",
            description: "Orders can only be placed on specific days.",
            variant: "destructive",
          })
          return
        }
      }

      // Add items to cart with ngrok header
      let addedItems = 0
      for (const item of order.order_items) {
        const cartResponse = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/orders/cart/add`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            "ngrok-skip-browser-warning": "true"
          },
          body: JSON.stringify({
            product_id: item.product_id,
            purchase_option_id: item.purchase_option_id,
            quantity: item.quantity,
            needs_grinding: item.needs_grinding,
          }),
        })

        if (cartResponse.ok) {
          addedItems++
        }
      }

      if (addedItems > 0) {
        toast({
          title: "Items Added to Cart",
          description: `${addedItems} items from order ${order.order_number} added to your cart.`,
        })
        router.push("/cart")
      } else {
        throw new Error("No items could be added to cart")
      }
    } catch (error) {
      console.error("Error reordering:", error)
      toast({
        title: "Reorder Failed",
        description: "Failed to add items to cart. Please try again.",
        variant: "destructive",
      })
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <DashboardNavbar selectedLocation={selectedLocation} cartItemCount={0} onSearch={() => {}} />

      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">My Orders</h1>
          <p className="text-muted-foreground">Track and manage your Quick Market orders</p>
        </div>

        {/* Refresh Button */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex-1">
            <div className="flex space-x-2 overflow-x-auto pb-2">
              {filterTabs.map((tab) => (
                <Button
                  key={tab.key}
                  variant={selectedStatus === tab.key ? "default" : "outline"}
                  onClick={() => setSelectedStatus(tab.key)}
                  className="whitespace-nowrap"
                  size="sm"
                >
                  {tab.label}
                </Button>
              ))}
            </div>
          </div>
          <Button 
            variant="outline" 
            onClick={fetchOrders}
            disabled={loading}
            className="ml-4"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        <div className="mb-8">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search by order number or product name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div className="space-y-2">
                      <Skeleton className="h-5 w-32" />
                      <Skeleton className="h-4 w-24" />
                    </div>
                    <Skeleton className="h-6 w-20" />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {Array.from({ length: 4 }).map((_, j) => (
                      <Skeleton key={j} className="h-4 w-full" />
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredOrders.length > 0 ? (
          <div className="space-y-4">
            {filteredOrders.map((order) => {
              const StatusIcon = statusConfig[order.status]?.icon || Clock
              return (
                <Card 
                  key={order.id} 
                  className="hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => handleViewDetails(order.id)}
                >
                  <CardContent className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="font-semibold text-lg">{order.order_number}</h3>
                        <p className="text-sm text-muted-foreground">
                          Placed on {formatDateTime(order.created_at)}
                        </p>
                      </div>
                      <Badge className={`${statusConfig[order.status]?.color || 'bg-gray-500'} text-white`}>
                        <StatusIcon className="h-3 w-3 mr-1" />
                        {order.status.replace(/_/g, " ").toUpperCase()}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                      <div className="flex items-center space-x-2">
                        <Package className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium">
                            {getItemCount(order.order_items)} items
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {order.order_items.length} product{order.order_items.length !== 1 ? "s" : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium">{formatDate(order.delivery_date)}</p>
                          <p className="text-xs text-muted-foreground">Delivery date</p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium">
                            {order.delivery_location || 'Not specified'}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {order.delivery_address
                              ? order.delivery_address.length > 30
                                ? `${order.delivery_address.substring(0, 30)}...`
                                : order.delivery_address
                              : "Pickup"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <CreditCard className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium">₦{order.grand_total.toLocaleString()}</p>
                          <p className="text-xs text-muted-foreground capitalize">
                            {order.payment_status}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                      <p className="text-sm font-medium mb-2">Order Items:</p>
                      <div className="space-y-1">
                        {order.order_items.slice(0, 3).map((item, index) => (
                          <p key={item.id} className="text-sm text-gray-600">
                            • {item.product_name} 
                            {item.option_name && ` (${item.option_name})`} 
                            × {item.quantity}
                            {item.needs_grinding && " - Ground"}
                          </p>
                        ))}
                        {order.order_items.length > 3 && (
                          <p className="text-sm text-gray-500">
                            +{order.order_items.length - 3} more items
                          </p>
                        )}
                        {order.order_items.length === 0 && (
                          <p className="text-sm text-gray-500">No items in this order</p>
                        )}
                      </div>
                    </div>

                    <div className="flex justify-between items-center">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={(e) => {
                          e.stopPropagation()
                          handleViewDetails(order.id)
                        }}
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        View Details
                      </Button>

                      {order.status === "delivered" && (
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={(e) => {
                            e.stopPropagation()
                            handleReorder(order)
                          }}
                        >
                          <RefreshCw className="h-4 w-4 mr-2" />
                          Reorder
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        ) : (
          <Card>
            <CardContent className="text-center py-12">
              <ShoppingCart className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
              <h2 className="text-xl font-semibold mb-2">No orders found</h2>
              <p className="text-muted-foreground mb-6">
                {searchQuery || selectedStatus !== "all"
                  ? "Try adjusting your filters or search terms"
                  : "You haven't placed any orders yet. Start shopping!"}
              </p>
              <Button onClick={() => router.push("/dashboard")}>
                Start Shopping
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}