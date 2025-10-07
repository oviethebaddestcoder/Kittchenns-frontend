"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { DashboardNavbar } from "@/components/dashboard-navbar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { useToast } from "@/hooks/use-toast"
import { Minus, Plus, Trash2, ShoppingCart, Package, Truck } from "lucide-react"
import { ToastContainer } from "@/components/ui/toast"
import { ordersApi } from "@/lib/orders"

interface CartResponse {
  cart: {
    id: string;
    created_at: string;
    updated_at: string;
  } | null;
  items: Array<{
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
  }>;
  summary: {
    item_count: number;
    total_quantity: number;
    subtotal: number;
  };
}

export default function CartPage() {
  const [cartData, setCartData] = useState<CartResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)
  const [selectedLocation] = useState("Yaba")
  const [cartItemCount, setCartItemCount] = useState(0)
  const { addToast, toasts, removeToast } = useToast()
  const router = useRouter()

  // Fetch cart count separately for navbar
  const fetchCartCount = useCallback(async () => {
    try {
      console.log("🛒 [Cart Page] Fetching cart count...")
      const response = await ordersApi.getCartCount()
      
      if (response.success && response.data) {
        const count = response.data.total_items || response.data.count || 0
        console.log("🛒 [Cart Page] Cart count:", count)
        setCartItemCount(count)
      } else {
        console.log("🛒 [Cart Page] No cart count, setting to 0")
        setCartItemCount(0)
      }
    } catch (error) {
      console.error("🛒 [Cart Page] Error fetching cart count:", error)
      setCartItemCount(0)
    }
  }, [])

  const fetchCart = useCallback(async () => {
    try {
      setLoading(true)
      console.log("🛒 [Cart Page] Fetching full cart...")
      
      const response = await ordersApi.getCart()
      console.log("🛒 [Cart Page] Cart response:", response)

      if (response.success && response.data) {
        setCartData(response.data as CartResponse)
        // Also update cart count from cart data
        setCartItemCount(response.data.summary?.item_count || 0)
      } else {
        console.warn("🛒 [Cart Page] No cart data, initializing empty cart")
        setCartData({
          cart: null,
          items: [],
          summary: { item_count: 0, total_quantity: 0, subtotal: 0 }
        })
        setCartItemCount(0)
      }
    } catch (error) {
      console.error("❌ [Cart Page] Error loading cart:", error)
      addToast({
        title: "Error",
        description: "Failed to load cart data. Please refresh the page.",
        type: "error",
      })
      setCartData({
        cart: null,
        items: [],
        summary: { item_count: 0, total_quantity: 0, subtotal: 0 }
      })
      setCartItemCount(0)
    } finally {
      setLoading(false)
    }
  }, [addToast])

  useEffect(() => {
    fetchCart()
  }, [fetchCart])

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        console.log("👁️ [Cart Page] Page visible, refreshing cart")
        fetchCart()
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange)
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange)
  }, [fetchCart])

  const updateQuantity = async (cartItemId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeItem(cartItemId)
      return
    }

    try {
      setUpdating(cartItemId)
      console.log("🔄 [Cart Page] Updating quantity:", { cartItemId, newQuantity })
      
      // Call API to update quantity
      const response = await ordersApi.updateCartItem(cartItemId, { quantity: newQuantity })
      console.log("🔄 [Cart Page] Update response:", response)

      if (response.success) {
        console.log("✅ [Cart Page] Quantity updated successfully")
        
        // Refresh both cart data AND cart count
        await Promise.all([
          fetchCart(),
          fetchCartCount()
        ])
        
        addToast({
          title: "Updated",
          description: "Cart quantity updated successfully.",
          type: "success",
        })
      } else {
        throw new Error(response.error || "Failed to update quantity")
      }
    } catch (error: any) {
      console.error("❌ [Cart Page] Error updating quantity:", error)
      addToast({
        title: "Error",
        description: error.message || "Failed to update quantity. Please try again.",
        type: "error",
      })
      // Refresh cart to get correct state
      await fetchCart()
    } finally {
      setUpdating(null)
    }
  }

  const removeItem = async (cartItemId: string) => {
    try {
      setUpdating(cartItemId)
      console.log("🗑️ [Cart Page] Removing item:", cartItemId)
      
      // Call API to remove item
      const response = await ordersApi.removeCartItem(cartItemId)
      console.log("🗑️ [Cart Page] Remove response:", response)

      if (response.success) {
        console.log("✅ [Cart Page] Item removed successfully")
        
        // Refresh both cart data AND cart count
        await Promise.all([
          fetchCart(),
          fetchCartCount()
        ])
        
        addToast({
          title: "Item Removed",
          description: "Item has been removed from your cart.",
          type: "success",
        })
      } else {
        throw new Error(response.error || "Failed to remove item")
      }
    } catch (error: any) {
      console.error("❌ [Cart Page] Error removing item:", error)
      addToast({
        title: "Error",
        description: error.message || "Failed to remove item. Please try again.",
        type: "error",
      })
      // Refresh cart to get correct state
      await fetchCart()
    } finally {
      setUpdating(null)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <DashboardNavbar selectedLocation={selectedLocation} cartItemCount={cartItemCount} />
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-200 rounded w-1/4"></div>
            <div className="h-64 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    )
  }

  const items = cartData?.items || []
  const summary = cartData?.summary || { item_count: 0, total_quantity: 0, subtotal: 0 }

  return (
    <div className="min-h-screen bg-background">
      <DashboardNavbar selectedLocation={selectedLocation} cartItemCount={cartItemCount} />

      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Shopping Cart</h1>
          <p className="text-muted-foreground">Review your items before checkout</p>
        </div>

        {items.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <ShoppingCart className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
              <h2 className="text-xl font-semibold mb-2">Your cart is empty</h2>
              <p className="text-muted-foreground mb-6">Add some delicious items to get started!</p>
              <Button onClick={() => router.push("/dashboard")}>Continue Shopping</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              <h2 className="text-xl font-semibold mb-4">Cart Items ({summary.item_count})</h2>

              {items.map((item) => (
                <Card key={item.id}>
                  <CardContent className="p-6">
                    <div className="flex space-x-4">
                      <div className="relative w-24 h-24 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                        <Image
                          src="/placeholder.svg"
                          alt={item.product_name}
                          fill
                          className="object-cover"
                        />
                      </div>

                      <div className="flex-1">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <h3 className="font-semibold text-lg">{item.product_name}</h3>
                            <p className="text-sm text-muted-foreground">{item.pen_size_name}</p>
                            <p className="text-sm font-medium text-foreground mt-1">
                              ₦{item.unit_price.toLocaleString()} per unit
                            </p>
                            {item.needs_grinding && item.grinding_fee > 0 && (
                              <p className="text-xs text-blue-600 mt-1">
                                + ₦{item.grinding_fee.toLocaleString()} grinding fee per unit
                              </p>
                            )}
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeItem(item.id)}
                            disabled={updating === item.id}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>

                        <div className="flex justify-between items-center">
                          <div className="flex items-center space-x-3">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              disabled={updating === item.id}
                              className="h-8 w-8 p-0"
                            >
                              <Minus className="h-4 w-4" />
                            </Button>
                            <span className="text-lg font-medium w-12 text-center">
                              {updating === item.id ? "..." : item.quantity}
                            </span>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              disabled={updating === item.id}
                              className="h-8 w-8 p-0"
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>

                          <div className="text-right">
                            <p className="text-xl font-bold text-primary">
                              ₦{item.subtotal.toLocaleString()}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {item.quantity} × ₦{(item.unit_price + (item.needs_grinding ? item.grinding_fee : 0)).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Package className="h-5 w-5" />
                    <span>Cart Summary</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-semibold">₦{summary.subtotal.toLocaleString()}</span>
                  </div>

                  <div className="flex justify-between">
                    <span>Total Quantity</span>
                    <span className="font-semibold">{summary.total_quantity} units</span>
                  </div>

                  <div className="flex justify-between">
                    <span>Items Count</span>
                    <span className="font-semibold">{summary.item_count} items</span>
                  </div>

                  <Separator />

                  <div className="flex justify-between font-semibold text-lg">
                    <span>Total</span>
                    <span>₦{summary.subtotal.toLocaleString()}</span>
                  </div>

                  <Button 
                    onClick={() => router.push("/checkout")} 
                    className="w-full h-12 text-base font-semibold"
                  >
                    <Truck className="h-5 w-5 mr-2" />
                    Proceed to Checkout
                  </Button>

                  <Button 
                    variant="outline" 
                    className="w-full bg-transparent" 
                    onClick={() => router.push("/dashboard")}
                  >
                    Continue Shopping
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
      <ToastContainer toasts={toasts} onClose={removeToast} />
    </div>
  )
}