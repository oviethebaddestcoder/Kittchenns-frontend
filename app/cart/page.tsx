"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { DashboardNavbar } from "@/components/dashboard-navbar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { useToast } from "@/hooks/use-toast"
import { Minus, Plus, Trash2, ShoppingCart, Package, Truck, ImageOff } from "lucide-react"
import { ToastContainer } from "@/components/ui/toast"
import { ordersApi } from "@/lib/orders"
import { productsApi } from "@/lib/products"  // Add this import

interface CartItem {
  id: string;
  product_id: string;
  product_name: string;
  purchase_option_id: string;
  option_name: string;
  quantity: number;
  unit_price: number;
  grinding_fee: number;
  needs_grinding: boolean;
  subtotal: number;
  is_heavy: boolean;
  category_type: string;
  // Store fetched image URL
  imageUrl?: string;
  imageLoading?: boolean;
  imageError?: boolean;
}

interface CartResponse {
  cart: {
    id: string;
    created_at: string;
    updated_at: string;
  } | null;
  items: CartItem[];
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

  // Fetch product image using the products API utility
  const fetchProductImage = useCallback(async (productId: string): Promise<string | null> => {
    try {
      console.log(`🖼️ [Cart] Fetching image for product: ${productId}`)
      
      // Use your existing products API utility - correct method name is getById
      const response = await productsApi.getById(productId)
      
      if (!response.success || !response.data) {
        console.warn(`⚠️ [Cart] Failed to fetch product ${productId}`)
        return null
      }
      
      const product = response.data
      
      // Try multiple possible locations for the image URL
      const imageUrl = product.main_image_url || 
                       product.image_url || 
                       product.product_image || 
                       null
      
      if (imageUrl) {
        console.log(`✅ [Cart] Image found for product ${productId}:`, imageUrl)
      } else {
        console.log(`⚠️ [Cart] No image URL in response for product ${productId}`)
      }
      
      return imageUrl
    } catch (error) {
      console.error(`❌ [Cart] Error fetching product image for ${productId}:`, error)
      return null
    }
  }, [])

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
        const cartResponse = response.data as CartResponse
        
        // Mark all items as loading images initially
        const itemsWithImageState = cartResponse.items.map(item => ({
          ...item,
          imageLoading: true,
          imageError: false,
        }))
        
        setCartData({
          ...cartResponse,
          items: itemsWithImageState
        })
        setCartItemCount(cartResponse.summary?.item_count || 0)
        
        // Fetch images for all products
        console.log("🖼️ [Cart Page] Fetching images for all cart items...")
        const imagePromises = cartResponse.items.map(async (item) => {
          const imageUrl = await fetchProductImage(item.product_id)
          return { itemId: item.id, imageUrl }
        })
        
        const imageResults = await Promise.all(imagePromises)
        
        // Update cart data with fetched images
        setCartData(prevData => {
          if (!prevData) return prevData
          
          return {
            ...prevData,
            items: prevData.items.map(item => {
              const result = imageResults.find(r => r.itemId === item.id)
              return {
                ...item,
                imageUrl: result?.imageUrl || undefined,
                imageLoading: false,
                imageError: !result?.imageUrl,
              }
            })
          }
        })
        
        console.log("✅ [Cart Page] All images fetched")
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
  }, [addToast, fetchProductImage])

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
      
      const response = await ordersApi.updateCartItem(cartItemId, { quantity: newQuantity })
      console.log("🔄 [Cart Page] Update response:", response)

      if (response.success) {
        console.log("✅ [Cart Page] Quantity updated successfully")
        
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
      await fetchCart()
    } finally {
      setUpdating(null)
    }
  }

  const removeItem = async (cartItemId: string) => {
    try {
      setUpdating(cartItemId)
      console.log("🗑️ [Cart Page] Removing item:", cartItemId)
      
      const response = await ordersApi.removeCartItem(cartItemId)
      console.log("🗑️ [Cart Page] Remove response:", response)

      if (response.success) {
        console.log("✅ [Cart Page] Item removed successfully")
        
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

      <div className="max-w-4xl mx-auto px-3 sm:px-4 py-4 sm:py-8 pb-20 sm:pb-8">
        <div className="mb-4 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-1 sm:mb-2">Shopping Cart</h1>
          <p className="text-sm sm:text-base text-muted-foreground">Review your items before checkout</p>
        </div>

        {items.length === 0 ? (
          <Card>
            <CardContent className="text-center py-8 sm:py-12">
              <ShoppingCart className="h-12 w-12 sm:h-16 sm:w-16 mx-auto text-muted-foreground mb-3 sm:mb-4" />
              <h2 className="text-lg sm:text-xl font-semibold mb-2">Your cart is empty</h2>
              <p className="text-sm sm:text-base text-muted-foreground mb-4 sm:mb-6">Add some delicious items to get started!</p>
              <Button onClick={() => router.push("/dashboard")} className="w-full sm:w-auto">Continue Shopping</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-8">
            <div className="lg:col-span-2 space-y-3 sm:space-y-4">
              <h2 className="text-lg sm:text-xl font-semibold mb-2 sm:mb-4">Cart Items ({summary.item_count})</h2>

              {items.map((item) => {
                return (
                  <Card key={item.id}>
                    <CardContent className="p-3 sm:p-6">
                      <div className="flex space-x-3 sm:space-x-4">
                        {/* Product Image - Responsive sizing */}
                        <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0 border border-gray-200">
                          {item.imageLoading ? (
                            // Loading state
                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200 animate-pulse">
                              <Package className="h-6 w-6 sm:h-8 sm:w-8 text-gray-400" />
                            </div>
                          ) : item.imageError || !item.imageUrl ? (
                            // Error state - show placeholder like ProductCard
                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200">
                              <ImageOff className="h-6 w-6 sm:h-8 sm:w-8 text-gray-400" />
                            </div>
                          ) : (
                            // Image loaded successfully
                            <Image
                              src={item.imageUrl}
                              alt={item.product_name}
                              fill
                              className="object-cover"
                              sizes="(max-width: 640px) 80px, 96px"
                              priority={false}
                              onError={() => {
                                console.error(`❌ [Cart] Image load error for ${item.product_name}`)
                                setCartData(prevData => {
                                  if (!prevData) return prevData
                                  return {
                                    ...prevData,
                                    items: prevData.items.map(i => 
                                      i.id === item.id ? { ...i, imageError: true } : i
                                    )
                                  }
                                })
                              }}
                            />
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-start mb-2 sm:mb-3 gap-2">
                            <div className="flex-1 min-w-0">
                              <h3 className="font-semibold text-sm sm:text-lg truncate">{item.product_name}</h3>
                              <p className="text-xs sm:text-sm text-muted-foreground truncate">{item.option_name}</p>
                              <p className="text-xs sm:text-sm font-medium text-foreground mt-0.5 sm:mt-1">
                                ₦{item.unit_price.toLocaleString()} per unit
                              </p>
                              {item.needs_grinding && item.grinding_fee > 0 && (
                                <p className="text-[10px] sm:text-xs text-blue-600 mt-0.5 sm:mt-1">
                                  + ₦{item.grinding_fee.toLocaleString()} grinding fee
                                </p>
                              )}
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeItem(item.id)}
                              disabled={updating === item.id}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50 h-8 w-8 p-0 flex-shrink-0"
                            >
                              <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            </Button>
                          </div>

                          <div className="flex justify-between items-center gap-3">
                            <div className="flex items-center space-x-2 sm:space-x-3">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                disabled={updating === item.id}
                                className="h-7 w-7 sm:h-8 sm:w-8 p-0"
                              >
                                <Minus className="h-3 w-3 sm:h-4 sm:w-4" />
                              </Button>
                              <span className="text-base sm:text-lg font-medium w-8 sm:w-12 text-center">
                                {updating === item.id ? "..." : item.quantity}
                              </span>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                disabled={updating === item.id}
                                className="h-7 w-7 sm:h-8 sm:w-8 p-0"
                              >
                                <Plus className="h-3 w-3 sm:h-4 sm:w-4" />
                              </Button>
                            </div>

                            <div className="text-right">
                              <p className="text-base sm:text-xl font-bold text-primary">
                                ₦{item.subtotal.toLocaleString()}
                              </p>
                              <p className="text-[10px] sm:text-xs text-muted-foreground">
                                {item.quantity} × ₦{(item.unit_price + (item.needs_grinding ? item.grinding_fee : 0)).toLocaleString()}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Summary Card - Fixed at bottom on mobile, sidebar on desktop */}
            <div className="lg:space-y-6">
              <Card className="lg:sticky lg:top-4">
                <CardHeader className="pb-3 sm:pb-6">
                  <CardTitle className="flex items-center space-x-2 text-base sm:text-lg">
                    <Package className="h-4 w-4 sm:h-5 sm:w-5" />
                    <span>Cart Summary</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 sm:space-y-4">
                  <div className="flex justify-between text-sm sm:text-base">
                    <span>Subtotal</span>
                    <span className="font-semibold">₦{summary.subtotal.toLocaleString()}</span>
                  </div>

                  <div className="flex justify-between text-sm sm:text-base">
                    <span>Total Quantity</span>
                    <span className="font-semibold">{summary.total_quantity} units</span>
                  </div>

                  <div className="flex justify-between text-sm sm:text-base">
                    <span>Items Count</span>
                    <span className="font-semibold">{summary.item_count} items</span>
                  </div>

                  <Separator />

                  <div className="flex justify-between font-semibold text-base sm:text-lg">
                    <span>Total</span>
                    <span>₦{summary.subtotal.toLocaleString()}</span>
                  </div>

                  <Button 
                    onClick={() => router.push("/checkout")} 
                    className="w-full h-11 sm:h-12 text-sm sm:text-base font-semibold"
                  >
                    <Truck className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
                    Proceed to Checkout
                  </Button>

                  <Button 
                    variant="outline" 
                    className="w-full bg-transparent text-sm sm:text-base" 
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