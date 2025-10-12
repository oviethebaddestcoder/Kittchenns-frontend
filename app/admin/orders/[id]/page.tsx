"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft,
  Package,
  Truck,
  Calendar,
  User,
  MapPin,
  Phone,
  Mail,
  CreditCard,
  FileText,
  X,
  Edit,
  Box,
  ShoppingCart,
  CheckCircle,
  AlertCircle,
  Download,
  Printer,
} from "lucide-react";
import { ToastContainer } from "@/components/ui/toast";
import Link from "next/link";
import { useAdminData } from "@/hooks/use-admin";
import { useParams, useRouter } from "next/navigation";

interface OrderItem {
  id: string;
  quantity: number;
  subtotal: number;
  unit_price: number;
  grinding_fee: number;
  product_name: string;
  needs_grinding: boolean;
  option_name: string;
  is_heavy: boolean;
  product_id: string;
  category_type: string;
  purchase_option_id: string | null;
  substitution_notes: string | null;
  substituted_product_id: string | null;
}

interface User {
  id: string;
  email: string;
  phone: string | null;
  location: string;
  last_name: string;
  first_name: string;
}

interface DeliveryPoint {
  name: string;
  address: string;
  location: string;
}

interface Package {
  name: string;
  display_name: string;
}

interface UserSubscription {
  packages: Package;
}

interface Order {
  id: string;
  order_number: string;
  user_id: string;
  subscription_id: string;
  delivery_fee: number;
  status: string;
  delivery_date: string;
  delivery_address: string;
  delivery_point_id: string | null;
  delivery_notes: string;
  payment_status: string;
  payment_reference: string;
  payment_method: string;
  assigned_route: string | null;
  admin_notes: string | null;
  cancelled_reason: string | null;
  cancelled_by: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
  packaging_fee: number;
  delivery_location: string;
  packaging_option_id: string;
  discount_code: string | null;
  grinding_fee: number;
  logistics_fee: number;
  discount_amount: number;
  vat_amount: number;
  grand_total: number;
  subtotal: number | null;
  order_type: string;
  phone_number: string | null;
  users: User;
  order_items: OrderItem[];
  delivery_points: DeliveryPoint | null;
  user_subscriptions: UserSubscription;
}

export default function OrderDetailPage() {
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const { toasts, addToast, removeToast } = useToast();
  const { token, isLoggedIn } = useAdminData();
  const params = useParams();
  const router = useRouter();
  const orderId = params.id as string;
 
  const statusOptions = [
    { value: "pending", label: "Pending" },
    { value: "confirmed", label: "Confirmed" },
    { value: "out_for_delivery", label: "Out for Delivery" },
    { value: "delivered", label: "Delivered" },
    { value: "cancelled", label: "Cancelled" },
    { value: "failed", label: "Failed" },
  ];

  const fetchOrder = async () => {
    try {
      if (!token) return;

      setLoading(true);
      const response = await fetch(
        process.env.NEXT_PUBLIC_API_BASE_URL + `/admin/orders/${orderId}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            "User-Agent": "QuickMarket-Admin/1.0",
            Accept: "application/json",
            "ngrok-skip-browser-warning": "true",
          },
        }
      );

      const data = await response.json();

      if (data.success) {
        setOrder(data.data);
      } else {
        throw new Error(data.error || "Failed to fetch order details");
      }
    } catch (error: any) {
  
      addToast({
        type: "error",
        title: "Error",
        description: "Failed to load order details",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isLoggedIn && orderId) {
      fetchOrder();
    }
  }, [isLoggedIn, orderId]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge className="bg-yellow-600 hover:bg-yellow-700 text-xs sm:text-sm">Pending</Badge>;
      case "confirmed":
        return <Badge className="bg-blue-600 hover:bg-blue-700 text-xs sm:text-sm">Confirmed</Badge>;
      case "out_for_delivery":
        return <Badge className="bg-orange-600 hover:bg-orange-700 text-xs sm:text-sm">Out for Delivery</Badge>;
      case "delivered":
        return <Badge className="bg-green-600 hover:bg-green-700 text-xs sm:text-sm">Delivered</Badge>;
      case "cancelled":
        return <Badge variant="destructive" className="text-xs sm:text-sm">Cancelled</Badge>;
      case "failed":
        return <Badge className="bg-red-600 hover:bg-red-700 text-xs sm:text-sm">Failed</Badge>;
      default:
        return <Badge variant="secondary" className="text-xs sm:text-sm">{status}</Badge>;
    }
  };

  const getPaymentStatusBadge = (paymentStatus: string) => {
    switch (paymentStatus) {
      case "paid":
        return <Badge className="bg-green-600 hover:bg-green-700 text-xs sm:text-sm">Paid</Badge>;
      case "pending":
        return <Badge className="bg-yellow-600 hover:bg-yellow-700 text-xs sm:text-sm">Pending</Badge>;
      case "failed":
        return <Badge variant="destructive" className="text-xs sm:text-sm">Failed</Badge>;
      case "refunded":
        return <Badge className="bg-gray-600 hover:bg-gray-700 text-xs sm:text-sm">Refunded</Badge>;
      default:
        return <Badge variant="secondary" className="text-xs sm:text-sm">{paymentStatus}</Badge>;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatCurrency = (amount: number) => {
    return `₦${amount?.toLocaleString() || '0'}`;
  };

  const updateOrderStatus = async (newStatus: string) => {
    if (!order) return;

    try {
      setUpdatingStatus(true);
      const response = await fetch(
        process.env.NEXT_PUBLIC_API_BASE_URL + `/admin/orders/${orderId}/status`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status: newStatus }),
        }
      );

      const data = await response.json();

      if (data.success) {
        setOrder(prev => prev ? { ...prev, status: newStatus } : null);
        addToast({
          type: "success",
          title: "Success",
          description: "Order status updated successfully",
        });
      } else {
        throw new Error(data.error || "Failed to update order status");
      }
    } catch (error: any) {
    
      addToast({
        type: "error",
        title: "Error",
        description: error.message || "Failed to update order status",
      });
    } finally {
      setUpdatingStatus(false);
    }
  };

  const cancelOrder = async (reason: string) => {
    if (!order) return;

    try {
      setCancelling(true);
      const response = await fetch(
        process.env.NEXT_PUBLIC_API_BASE_URL + `/admin/orders/${orderId}/cancel`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ reason }),
        }
      );

      const data = await response.json();

      if (data.success) {
        setOrder(prev => prev ? { 
          ...prev, 
          status: 'cancelled', 
          cancelled_reason: reason,
          cancelled_at: new Date().toISOString()
        } : null);
        setShowCancelModal(false);
        addToast({
          type: "success",
          title: "Success",
          description: "Order cancelled successfully",
        });
      } else {
        throw new Error(data.error || "Failed to cancel order");
      }
    } catch (error: any) {
    
      addToast({
        type: "error",
        title: "Error",
        description: error.message || "Failed to cancel order",
      });
    } finally {
      setCancelling(false);
    }
  };

  const canCancelOrder = (order: Order) => {
    return !['cancelled', 'delivered', 'failed'].includes(order.status);
  };

  const canUpdateStatus = (order: Order) => {
    return !['cancelled', 'delivered', 'failed'].includes(order.status);
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-6">
          <div className="flex items-center gap-3 sm:gap-4 mb-4 sm:mb-6">
            <Skeleton className="h-5 w-5 sm:h-6 sm:w-6" />
            <Skeleton className="h-5 w-32 sm:h-6 sm:w-48" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
            <div className="lg:col-span-2 space-y-4 sm:space-y-6">
              <Skeleton className="h-28 sm:h-32 w-full" />
              <Skeleton className="h-48 sm:h-64 w-full" />
            </div>
            <div className="space-y-4 sm:space-y-6">
              <Skeleton className="h-40 sm:h-48 w-full" />
              <Skeleton className="h-28 sm:h-32 w-full" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 sm:p-12 text-center">
            <div className="text-gray-400 mb-4">
              <Package className="h-12 w-12 sm:h-16 sm:w-16 mx-auto mb-4" />
              <p className="text-base sm:text-lg font-medium text-gray-900 mb-2">
                Order Not Found
              </p>
              <p className="text-sm sm:text-base text-gray-600">
                The order you're looking for doesn't exist or you don't have permission to view it.
              </p>
            </div>
            <Link href="/admin/orders">
              <Button className="w-full sm:w-auto">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Orders
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header Section */}
      <div className="bg-white border-b border-gray-200 print:hidden">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-6">
          <div className="flex flex-col space-y-3 sm:space-y-4">
            <Link href="/admin/orders">
              <Button variant="outline" size="sm" className="w-full sm:w-auto">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Orders
              </Button>
            </Link>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                Order Details
              </h1>
              <p className="text-sm sm:text-base text-gray-600 mt-1 break-all">
                {order.order_number}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Left Column - Order Items and Details */}
          <div className="lg:col-span-2 space-y-4 sm:space-y-6">
            {/* Order Status Card */}
            <Card>
              <CardContent className="p-4 sm:p-6">
                <div className="flex flex-col space-y-3 sm:space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {getStatusBadge(order.status)}
                    {getPaymentStatusBadge(order.payment_status)}
                  </div>
                  <div className="text-xs sm:text-sm text-gray-600">
                    Created: {formatDate(order.created_at)}
                  </div>
                  
                  {canUpdateStatus(order) && (
                    <div className="flex flex-col sm:flex-row gap-2">
                      <select
                        value={order.status}
                        onChange={(e) => updateOrderStatus(e.target.value)}
                        disabled={updatingStatus}
                        className="flex-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                      >
                        {statusOptions
                          .filter(option => option.value !== 'cancelled' && option.value !== 'failed')
                          .map(option => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                      </select>
                      
                      {canCancelOrder(order) && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setShowCancelModal(true)}
                          className="w-full sm:w-auto text-red-600 border-red-200 hover:bg-red-50"
                        >
                          <X className="h-4 w-4 sm:mr-2" />
                          <span className="hidden sm:inline">Cancel Order</span>
                          <span className="sm:hidden">Cancel</span>
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                {order.cancelled_reason && (
                  <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-md">
                    <p className="text-xs sm:text-sm text-red-800">
                      <strong>Cancellation Reason:</strong> {order.cancelled_reason}
                    </p>
                    {order.cancelled_at && (
                      <p className="text-xs sm:text-sm text-red-600 mt-1">
                        Cancelled on: {formatDate(order.cancelled_at)}
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
{/* Order Items - Enhanced Version */}
<Card>
  <CardContent className="p-4 sm:p-6">
    <h3 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4 flex items-center gap-2">
      <ShoppingCart className="h-4 w-4 sm:h-5 sm:w-5" />
      Order Items
    </h3>
    <div className="space-y-3 sm:space-y-4">
      {order.order_items.map((item) => (
        <div key={item.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-3 border-b border-gray-200 last:border-b-0 gap-3">
          <div className="flex-1">
            <div className="flex items-start gap-2 sm:gap-3">
              <div className="bg-gray-100 rounded-lg p-2 flex-shrink-0">
                <Package className="h-5 w-5 sm:h-6 sm:w-6 text-gray-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-medium text-sm sm:text-base text-gray-900 break-words">
                  {item.product_name}
                </h4>
                
                {/* Enhanced Purchase Options Display */}
                <div className="mt-2 space-y-2">
                  {/* Parse and display option_name in a more user-friendly way */}
                  {item.option_name && item.option_name !== "Price" && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-gray-700">Option:</span>
                      <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                        {item.option_name}
                      </Badge>
                    </div>
                  )}
                  
                  {/* Product details */}
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline" className="text-xs bg-gray-50 text-gray-600 border-gray-200 capitalize">
                      {item.category_type}
                    </Badge>
                    
                    {item.is_heavy && (
                      <Badge variant="outline" className="text-xs bg-orange-50 text-orange-700 border-orange-200">
                        ⚡ Heavy Item
                      </Badge>
                    )}
                    
                    {item.needs_grinding && (
                      <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
                        🔧 Needs Grinding
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Quantity and pricing */}
                <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs sm:text-sm text-gray-600 mt-2">
                  <span className="font-medium">Qty: {item.quantity}</span>
                  <span className="font-medium">Price: {formatCurrency(item.unit_price)} each</span>
                </div>
              </div>
            </div>
          </div>
          <div className="text-left sm:text-right pl-11 sm:pl-0">
            <div className="font-semibold text-sm sm:text-base text-gray-900">
              {formatCurrency(item.subtotal)}
            </div>
            {item.grinding_fee > 0 && (
              <div className="text-xs sm:text-sm text-gray-600">
                + {formatCurrency(item.grinding_fee)} grinding
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  </CardContent>
</Card>
            {/* Delivery Information */}
            <Card>
              <CardContent className="p-4 sm:p-6">
                <h3 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4 flex items-center gap-2">
                  <Truck className="h-4 w-4 sm:h-5 sm:w-5" />
                  Delivery Information
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:gap-4">
                  <div>
                    <label className="text-xs sm:text-sm font-medium text-gray-600">Delivery Date</label>
                    <div className="flex items-center gap-2 mt-1">
                      <Calendar className="h-3 w-3 sm:h-4 sm:w-4 text-gray-400 flex-shrink-0" />
                      <span className="text-sm sm:text-base text-gray-900 break-words">{formatDate(order.delivery_date)}</span>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs sm:text-sm font-medium text-gray-600">Delivery Location</label>
                    <div className="flex items-center gap-2 mt-1">
                      <MapPin className="h-3 w-3 sm:h-4 sm:w-4 text-gray-400 flex-shrink-0" />
                      <span className="text-sm sm:text-base text-gray-900 break-words">{order.delivery_location}</span>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs sm:text-sm font-medium text-gray-600">Delivery Address</label>
                    <div className="mt-1 p-3 bg-gray-50 rounded-md border border-gray-200">
                      <p className="text-sm sm:text-base text-gray-900 whitespace-pre-wrap break-words">
                        {order.delivery_points?.address || order.delivery_address}
                      </p>
                      {order.delivery_points && (
                        <p className="text-xs sm:text-sm text-gray-600 mt-1">
                          <strong>Pickup Point:</strong> {order.delivery_points.name}
                        </p>
                      )}
                    </div>
                  </div>
                  {order.delivery_notes && (
                    <div>
                      <label className="text-xs sm:text-sm font-medium text-gray-600">Delivery Notes</label>
                      <div className="mt-1 p-3 bg-blue-50 rounded-md border border-blue-200">
                        <p className="text-sm sm:text-base text-blue-900 break-words">{order.delivery_notes}</p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Summary and Customer Info */}
          <div className="space-y-4 sm:space-y-6">
            {/* Order Summary */}
            <Card>
              <CardContent className="p-4 sm:p-6">
                <h3 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4 flex items-center gap-2">
                  <FileText className="h-4 w-4 sm:h-5 sm:w-5" />
                  Order Summary
                </h3>
                <div className="space-y-2 sm:space-y-3">
                  <div className="flex justify-between text-sm sm:text-base">
                    <span className="text-gray-600">Subtotal</span>
                    <span className="text-gray-900">{formatCurrency(order.subtotal || 0)}</span>
                  </div>
                  {order.delivery_fee > 0 && (
                    <div className="flex justify-between text-sm sm:text-base">
                      <span className="text-gray-600">Delivery Fee</span>
                      <span className="text-gray-900">{formatCurrency(order.delivery_fee)}</span>
                    </div>
                  )}
                  {order.packaging_fee > 0 && (
                    <div className="flex justify-between text-sm sm:text-base">
                      <span className="text-gray-600">Packaging Fee</span>
                      <span className="text-gray-900">{formatCurrency(order.packaging_fee)}</span>
                    </div>
                  )}
                  {order.grinding_fee > 0 && (
                    <div className="flex justify-between text-sm sm:text-base">
                      <span className="text-gray-600">Grinding Fee</span>
                      <span className="text-gray-900">{formatCurrency(order.grinding_fee)}</span>
                    </div>
                  )}
                  {order.logistics_fee > 0 && (
                    <div className="flex justify-between text-sm sm:text-base">
                      <span className="text-gray-600">Logistics Fee</span>
                      <span className="text-gray-900">{formatCurrency(order.logistics_fee)}</span>
                    </div>
                  )}
                  {order.discount_amount > 0 && (
                    <div className="flex justify-between text-sm sm:text-base text-green-600">
                      <span>Discount</span>
                      <span>-{formatCurrency(order.discount_amount)}</span>
                    </div>
                  )}
                  {order.vat_amount > 0 && (
                    <div className="flex justify-between text-sm sm:text-base">
                      <span className="text-gray-600">VAT</span>
                      <span className="text-gray-900">{formatCurrency(order.vat_amount)}</span>
                    </div>
                  )}
                  <div className="border-t border-gray-200 pt-2 sm:pt-3">
                    <div className="flex justify-between text-base sm:text-lg font-semibold">
                      <span className="text-gray-900">Total</span>
                      <span className="text-gray-900">{formatCurrency(order.grand_total)}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

  {/* Customer Information */}
<Card>
  <CardContent className="p-4 sm:p-6">
    <h3 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4 flex items-center gap-2">
      <User className="h-4 w-4 sm:h-5 sm:w-5" />
      Customer Information
    </h3>
    <div className="space-y-2 sm:space-y-3">
      {/* Subscription Status - Fixed Logic */}
      <div className="flex justify-between items-center pb-2 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <span className="text-sm sm:text-base text-gray-600">Subscription Status</span>
        </div>
        {order.subscription_id ? (
          <Badge className="bg-green-100 text-green-800 border-green-200">
            <CheckCircle className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
            Subscribed
          </Badge>
        ) : (
          <Badge variant="outline" className="text-gray-500 border-gray-300">
            <X className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
            Not Subscribed
          </Badge>
        )}
      </div>

      {/* Customer Details */}
      <div className="flex items-center gap-2">
        <User className="h-3 w-3 sm:h-4 sm:w-4 text-gray-400 flex-shrink-0" />
        <span className="text-sm sm:text-base text-gray-900 break-words">
          {order.users.first_name} {order.users.last_name}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <Mail className="h-3 w-3 sm:h-4 sm:w-4 text-gray-400 flex-shrink-0" />
        <span className="text-sm sm:text-base text-gray-900 break-all">{order.users.email}</span>
      </div>
      {(order.phone_number || order.users.phone) && (
        <div className="flex items-center gap-2">
          <Phone className="h-3 w-3 sm:h-4 sm:w-4 text-gray-400 flex-shrink-0" />
          <span className="text-sm sm:text-base text-gray-900">{order.phone_number || order.users.phone}</span>
        </div>
      )}
      <div className="flex items-center gap-2">
        <MapPin className="h-3 w-3 sm:h-4 sm:w-4 text-gray-400 flex-shrink-0" />
        <span className="text-sm sm:text-base text-gray-900 break-words">{order.users.location}</span>
      </div>

      {/* Subscription Details (if subscribed) */}
      {order.subscription_id && (
        <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-start gap-2">
            <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 text-green-600 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm sm:text-base font-medium text-green-800">
                Active Subscription
              </p>
              <div className="mt-2 space-y-1 text-xs sm:text-sm text-green-700">
                <div className="flex justify-between">
                  <span>Subscription ID:</span>
                  <code className="bg-green-100 px-2 py-1 rounded break-all">
                    {order.subscription_id}
                  </code>
                </div>
                {/* Show package details if available */}
                {order.user_subscriptions?.packages && (
                  <div className="flex justify-between">
                    <span>Package:</span>
                    <span className="font-medium">
                      {order.user_subscriptions.packages.display_name || order.user_subscriptions.packages.name}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* No Subscription Message */}
      {!order.subscription_id && (
        <div className="mt-3 p-3 bg-gray-50 border border-gray-200 rounded-lg">
          <div className="flex items-start gap-2">
            <X className="h-4 w-4 sm:h-5 sm:w-5 text-gray-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm sm:text-base font-medium text-gray-700">
                No Active Subscription
              </p>
              <p className="text-xs sm:text-sm text-gray-600 mt-1">
                This is a one-time purchase order
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  </CardContent>
</Card>

            {/* Payment Information */}
            <Card>
              <CardContent className="p-4 sm:p-6">
                <h3 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4 flex items-center gap-2">
                  <CreditCard className="h-4 w-4 sm:h-5 sm:w-5" />
                  Payment Information
                </h3>
                <div className="space-y-2 sm:space-y-3">
                  <div className="flex justify-between text-sm sm:text-base">
                    <span className="text-gray-600">Payment Method</span>
                    <span className="text-gray-900 capitalize">{order.payment_method}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm sm:text-base text-gray-600">Payment Status</span>
                    {getPaymentStatusBadge(order.payment_status)}
                  </div>
                  {order.payment_reference && (
                    <div>
                      <label className="text-xs sm:text-sm font-medium text-gray-600">Reference</label>
                      <p className="text-xs sm:text-sm text-gray-900 font-mono mt-1 break-all">{order.payment_reference}</p>
                    </div>
                  )}
                  {order.discount_code && (
                    <div>
                      <label className="text-xs sm:text-sm font-medium text-gray-600">Discount Code</label>
                      <p className="text-sm text-gray-900 mt-1">{order.discount_code}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Cancel Order Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-md">
            <CardContent className="p-4 sm:p-6">
              <h3 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4">Cancel Order</h3>
              <p className="text-sm sm:text-base text-gray-600 mb-4">
                Are you sure you want to cancel order{" "}
                <strong className="break-all">{order.order_number}</strong>? This action cannot be undone.
              </p>
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 justify-end">
                <Button
                  variant="outline"
                  onClick={() => setShowCancelModal(false)}
                  className="w-full sm:w-auto"
                >
                  Keep Order
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => cancelOrder("Cancelled by admin")}
                  disabled={cancelling}
                  className="w-full sm:w-auto"
                >
                  {cancelling ? "Cancelling..." : "Cancel Order"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <ToastContainer toasts={toasts} onClose={removeToast} />
    </div>
  );
}