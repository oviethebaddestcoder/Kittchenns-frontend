"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { DashboardNavbar } from "@/components/dashboard-navbar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CheckCircle, Loader2, XCircle, Package, Truck } from "lucide-react"

export default function PaymentSuccessPage() {
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying')
  const [orderData, setOrderData] = useState<any>(null)
  const [error, setError] = useState<string>('')
  const router = useRouter()
  const searchParams = useSearchParams()

  useEffect(() => {
    const verifyPayment = async () => {
      const reference = searchParams.get('reference')
      
      if (!reference) {
        setError('Payment reference is missing')
        setStatus('error')
        return
      }

      try {
        // Get token - check multiple possible storage keys
        const token = localStorage.getItem('token') || 
                     localStorage.getItem('auth_token') || 
                     localStorage.getItem('accessToken')
        
        console.log('🔐 Token exists:', !!token)
        console.log('📝 Reference:', reference)
        
        if (!token) {
          setError('Authentication required. Please login again.')
          setStatus('error')
          setTimeout(() => router.push('/login'), 2000)
          return
        }

        // Call your actual backend endpoint
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/orders/payment/verify`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ reference })
        })
        
        console.log('📡 Response status:', response.status)

        const data = await response.json()

        if (data.success) {
          setStatus('success')
          setOrderData(data.data)
          
          // Clear cart from localStorage
          localStorage.removeItem('quickmarket_cart')
          localStorage.removeItem('pending_order')
          
          // Redirect to dashboard after 3 seconds
          setTimeout(() => {
            router.push('/orders')
          }, 3000)
        } else {
          setError(data.message || 'Payment verification failed')
          setStatus('error')
        }
      } catch (err) {
        console.error('Verification error:', err)
        setError('Failed to verify payment. Please contact support.')
        setStatus('error')
      }
    }

    verifyPayment()
  }, [searchParams, router])

  if (status === 'verifying') {
    return (
      <div className="min-h-screen bg-background">
        <DashboardNavbar selectedLocation="Yaba" cartItemCount={0} onSearch={() => {}} />
        <div className="max-w-2xl mx-auto px-4 py-8">
          <Card>
            <CardContent className="text-center py-12">
              <Loader2 className="h-16 w-16 animate-spin mx-auto text-primary mb-4" />
              <h2 className="text-2xl font-bold mb-2">Verifying Your Payment</h2>
              <p className="text-muted-foreground">Please wait while we confirm your payment...</p>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="min-h-screen bg-background">
        <DashboardNavbar selectedLocation="Yaba" cartItemCount={0} onSearch={() => {}} />
        <div className="max-w-2xl mx-auto px-4 py-8">
          <Card>
            <CardContent className="text-center py-12">
              <XCircle className="h-16 w-16 mx-auto text-red-600 mb-4" />
              <h2 className="text-2xl font-bold mb-2">Payment Verification Failed</h2>
              <p className="text-muted-foreground mb-6">{error}</p>
              <div className="space-y-3">
                <Button onClick={() => router.push('/cart')} className="w-full">
                  Return to Cart
                </Button>
                <Button variant="outline" onClick={() => router.push('/dashboard')} className="w-full">
                  Go to Dashboard
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <DashboardNavbar selectedLocation="Yaba" cartItemCount={0} onSearch={() => {}} />
      
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Success Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-green-100 rounded-full mb-6">
            <CheckCircle className="h-10 w-10 text-green-600" />
          </div>
          <h1 className="text-4xl font-bold mb-3">Payment Successful!</h1>
          <p className="text-lg text-muted-foreground mb-2">Your order has been confirmed</p>
          <p className="text-sm text-muted-foreground">Redirecting to your orders in 3 seconds...</p>
        </div>

        {/* Order Summary */}
        {orderData?.order && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Package className="h-5 w-5" />
                <span>Order Confirmation</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="font-medium">Order Number</span>
                <Badge variant="outline" className="font-mono">
                  {orderData.order.order_number}
                </Badge>
              </div>

              <div className="flex justify-between items-center">
                <span className="font-medium">Payment Reference</span>
                <span className="font-mono text-sm text-muted-foreground">
                  {orderData.order.payment_reference}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="font-medium">Total Amount</span>
                <span className="text-lg font-bold text-green-600">
                  ₦{orderData.order.grand_total.toLocaleString()}
                </span>
              </div>

              {orderData.order.delivery_date && (
                <div className="flex items-start space-x-3 pt-4 border-t">
                  <Truck className="h-5 w-5 text-primary mt-0.5" />
                  <div>
                    <p className="font-medium">Expected Delivery</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(orderData.order.delivery_date).toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Order Items */}
        {orderData?.order?.order_items && orderData.order.order_items.length > 0 && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Order Items ({orderData.order.order_items.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {orderData.order.order_items.map((item: any) => (
                  <div key={item.id} className="flex justify-between items-center">
                    <div className="flex-1">
                      <span className="font-medium">{item.product_name}</span>
                      <span className="text-muted-foreground ml-2">
                        × {item.quantity} {item.option_name}
                      </span>
                    </div>
                    <span className="font-medium">₦{item.subtotal.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Action Buttons */}
        <div className="space-y-3">
          <Button 
            onClick={() => router.push('/orders')} 
            className="w-full h-12 text-base font-semibold"
          >
            <Package className="h-5 w-5 mr-2" />
            View My Orders
          </Button>

          <Button 
            variant="outline" 
            onClick={() => router.push('/dashboard')} 
            className="w-full"
          >
            Continue Shopping
          </Button>
        </div>
      </div>
    </div>
  )
}