"use client"

import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { toast } from "sonner"
import { DashboardNavbar } from "@/components/dashboard-navbar"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  ArrowLeft,
  Package,
  Calendar,
  MapPin,
  CreditCard,
  Clock,
  CheckCircle,
  Truck,
  XCircle,
  Phone,
  FileText,
  ShoppingBag,
  User,
} from "lucide-react"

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

interface OrderSummary {
  subtotal: number
  delivery_fee: number
  packaging_fee: number
  discount_amount: number
  vat_amount: number
  grand_total: number
}

const statusConfig = {
  pending: { color: "bg-yellow-500", textColor: "text-yellow-700", bgColor: "bg-yellow-50", icon: Clock },
  confirmed: { color: "bg-blue-500", textColor: "text-blue-700", bgColor: "bg-blue-50", icon: CheckCircle },
  out_for_delivery: { color: "bg-orange-500", textColor: "text-orange-700", bgColor: "bg-orange-50", icon: Truck },
  delivered: { color: "bg-green-500", textColor: "text-green-700", bgColor: "bg-green-50", icon: CheckCircle },
  cancelled: { color: "bg-red-500", textColor: "text-red-700", bgColor: "bg-red-50", icon: XCircle },
}

export default function OrderDetailsPage() {
  const [order, setOrder] = useState<Order | null>(null)
  const [orderSummary, setOrderSummary] = useState<OrderSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const params = useParams()
  const orderId = params?.id as string

  useEffect(() => {
    if (!orderId) {
      toast.error("Order ID is missing")
      router.push("/orders")
      return
    }

    fetchOrderDetails()
  }, [orderId, router])

  const fetchOrderDetails = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem("auth_token")
      
      if (!token) {
        toast.error("Please login to view order details")
        router.push("/login")
        return
      }

      console.log("📦 [Order Details] Fetching order:", orderId)

      // FIXED: Correct URL without double /api
      const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL
      const url = `${baseUrl}/orders/${orderId}`
      
      console.log("🌐 [Order Details] Fetching from:", url)

      const response = await fetch(url, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true"
        },
      })

      console.log("📡 [Order Details] Response status:", response.status)

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error("Order not found")
        }
        throw new Error(`Failed to fetch order details: ${response.status}`)
      }

      const data = await response.json()
      console.log("✅ [Order Details] Order data received:", data)

      // FIXED: Handle the correct API response structure
      if (data.success && data.data) {
        // The order is nested under data.order
        if (data.data.order) {
          setOrder(data.data.order)
          console.log("✅ [Order Details] Order set successfully")
        } else {
          throw new Error("Order data not found in response")
        }

        // Set order summary if available
        if (data.data.order_summary) {
          setOrderSummary(data.data.order_summary)
          console.log("✅ [Order Details] Order summary set successfully")
        }
      } else {
        throw new Error(data.message || "Failed to fetch order details")
      }
    } catch (error: any) {
      console.error("❌ [Order Details] Error fetching order:", error)
      toast.error(error.message || "Failed to load order details")
      router.push("/orders")
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    } catch (error) {
      return "Invalid date"
    }
  }

  const formatDateTime = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    } catch (error) {
      return "Invalid date"
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <DashboardNavbar selectedLocation="Yaba" cartItemCount={0} onSearch={() => {}} />
        <div className="max-w-5xl mx-auto px-4 py-8">
          <Skeleton className="h-10 w-48 mb-8" />
          <div className="space-y-6">
            <Card>
              <CardContent className="p-6">
                <Skeleton className="h-8 w-64 mb-4" />
                <div className="space-y-3">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-background">
        <DashboardNavbar selectedLocation="Yaba" cartItemCount={0} onSearch={() => {}} />
        <div className="max-w-5xl mx-auto px-4 py-8 text-center">
          <h1 className="text-2xl font-bold mb-4">Order Not Found</h1>
          <p className="text-muted-foreground mb-6">
            The order you're looking for doesn't exist or you don't have permission to view it.
          </p>
          <Button onClick={() => router.push("/orders")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Orders
          </Button>
        </div>
      </div>
    )
  }

  const StatusIcon = statusConfig[order.status]?.icon || Clock

  return (
    <div className="min-h-screen bg-background">
      <DashboardNavbar selectedLocation="Yaba" cartItemCount={0} onSearch={() => {}} />

      <div className="max-w-5xl mx-auto px-4 py-8">
        <Button
          variant="ghost"
          onClick={() => router.push("/orders")}
          className="mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Orders
        </Button>

        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <h1 className="text-3xl font-bold">{order.order_number}</h1>
            <Badge className={`${statusConfig[order.status]?.color || 'bg-gray-500'} text-white`}>
              <StatusIcon className="h-3 w-3 mr-1" />
              {order.status.replace(/_/g, " ").toUpperCase()}
            </Badge>
          </div>
          <p className="text-muted-foreground">
            Placed on {formatDateTime(order.created_at)}
          </p>
        </div>

        <div className="grid gap-6">
          {/* Order Items */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Package className="h-5 w-5 mr-2" />
                Order Items ({order.order_items?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {order.order_items && order.order_items.length > 0 ? (
                <div className="space-y-4">
                  {order.order_items.map((item) => (
                    <div
                      key={item.id}
                      className="flex justify-between items-start p-4 border rounded-lg"
                    >
                      <div className="flex-1">
                        <h4 className="font-semibold">{item.product_name}</h4>
                        {item.option_name && (
                          <p className="text-sm text-muted-foreground">
                            {item.option_name}
                          </p>
                        )}
                        <div className="flex gap-4 mt-2 text-sm text-muted-foreground">
                          <span>Quantity: {item.quantity}</span>
                          <span>Unit Price: ₦{item.unit_price.toLocaleString()}</span>
                          {item.grinding_fee > 0 && (
                            <span>Grinding: ₦{item.grinding_fee.toLocaleString()}</span>
                          )}
                        </div>
                        <div className="flex gap-2 mt-2">
                          {item.needs_grinding && (
                            <Badge variant="outline" className="text-xs">
                              Ground
                            </Badge>
                          )}
                          {item.is_heavy && (
                            <Badge variant="outline" className="text-xs">
                              Heavy Item
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">₦{item.subtotal.toLocaleString()}</p>
                        <p className="text-sm text-muted-foreground">
                          {item.quantity} × ₦{item.unit_price.toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <ShoppingBag className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No items in this order</p>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Delivery Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <MapPin className="h-5 w-5 mr-2" />
                  Delivery Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start space-x-3">
                  <Calendar className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm text-muted-foreground">Delivery Date</p>
                    <p className="font-medium">{formatDate(order.delivery_date)}</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm text-muted-foreground">Delivery Type</p>
                    <p className="font-medium capitalize">{order.order_type || 'delivery'}</p>
                  </div>
                </div>

                {order.delivery_location && (
                  <div className="flex items-start space-x-3">
                    <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div>
                      <p className="text-sm text-muted-foreground">Location</p>
                      <p className="font-medium capitalize">{order.delivery_location}</p>
                    </div>
                  </div>
                )}

                {order.delivery_address && (
                  <div className="flex items-start space-x-3">
                    <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div>
                      <p className="text-sm text-muted-foreground">Delivery Address</p>
                      <p className="font-medium">{order.delivery_address}</p>
                    </div>
                  </div>
                )}

                {order.phone_number && (
                  <div className="flex items-start space-x-3">
                    <Phone className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div>
                      <p className="text-sm text-muted-foreground">Phone Number</p>
                      <p className="font-medium">{order.phone_number}</p>
                    </div>
                  </div>
                )}

                {order.delivery_notes && (
                  <div className="flex items-start space-x-3">
                    <FileText className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div>
                      <p className="text-sm text-muted-foreground">Delivery Notes</p>
                      <p className="font-medium">{order.delivery_notes}</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Payment & Customer Information */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <CreditCard className="h-5 w-5 mr-2" />
                    Payment Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Payment Status</p>
                    <Badge
                      variant={
                        order.payment_status === "paid" 
                          ? "default" 
                          : order.payment_status === "pending"
                            ? "secondary"
                            : "destructive"
                      }
                      className="mt-1"
                    >
                      {order.payment_status.toUpperCase()}
                    </Badge>
                  </div>

                  <div>
                    <p className="text-sm text-muted-foreground">Payment Method</p>
                    <p className="font-medium capitalize">{order.payment_method}</p>
                  </div>

                  <div>
                    <p className="text-sm text-muted-foreground">Payment Reference</p>
                    <p className="font-medium text-sm break-all">{order.payment_reference}</p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <User className="h-5 w-5 mr-2" />
                    Customer Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <p className="text-sm text-muted-foreground">User ID</p>
                    <p className="font-medium text-sm">{order.user_id}</p>
                  </div>
                  {order.subscription_id && (
                    <div>
                      <p className="text-sm text-muted-foreground">Subscription</p>
                      <p className="font-medium text-sm">Active</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Order Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <FileText className="h-5 w-5 mr-2" />
                Order Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-medium">
                    ₦{(orderSummary?.subtotal || order.subtotal || 0).toLocaleString()}
                  </span>
                </div>

                {order.delivery_fee > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Delivery Fee</span>
                    <span className="font-medium">₦{order.delivery_fee.toLocaleString()}</span>
                  </div>
                )}

                {order.packaging_fee > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Packaging Fee</span>
                    <span className="font-medium">₦{order.packaging_fee.toLocaleString()}</span>
                  </div>
                )}

                {order.grinding_fee > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Grinding Fee</span>
                    <span className="font-medium">₦{order.grinding_fee.toLocaleString()}</span>
                  </div>
                )}

                {order.logistics_fee > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Logistics Fee</span>
                    <span className="font-medium">₦{order.logistics_fee.toLocaleString()}</span>
                  </div>
                )}

                {order.discount_amount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Discount</span>
                    <span className="font-medium">-₦{order.discount_amount.toLocaleString()}</span>
                  </div>
                )}

                {order.vat_amount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">VAT</span>
                    <span className="font-medium">₦{order.vat_amount.toLocaleString()}</span>
                  </div>
                )}

                <div className="border-t pt-3 flex justify-between text-lg font-bold">
                  <span>Grand Total</span>
                  <span>₦{order.grand_total.toLocaleString()}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}