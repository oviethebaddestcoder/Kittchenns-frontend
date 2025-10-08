"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  Search,
  Package,
  Truck,
  Calendar,
  User,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
  Edit,
  Box,
  ShoppingCart,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import { ToastContainer } from "@/components/ui/toast";
import Link from "next/link";
import { useAdminData } from "@/hooks/use-admin";

interface OrderItem {
  id: string;
  quantity: number;
  subtotal: number;
  unit_price: number;
  grinding_fee: number;
  product_name: string;
  needs_grinding: boolean;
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

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export default function AdminOrdersPage() {
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [filteredOrders, setFilteredOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState<string>("");
  const [selectedPaymentStatus, setSelectedPaymentStatus] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancellingOrder, setCancellingOrder] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);
  const { toasts, addToast, removeToast } = useToast();
  const { token, isLoggedIn } = useAdminData();
  const abortControllerRef = useRef<AbortController | null>(null);

  // Correct status options based on API
  const statusOptions = [
    { value: "", label: "All Statuses" },
    { value: "pending", label: "Pending" },
    { value: "confirmed", label: "Confirmed" },
    { value: "processing", label: "Processing" },
    { value: "packed", label: "Packed" },
    { value: "out_for_delivery", label: "Out for Delivery" },
    { value: "delivered", label: "Delivered" },
    { value: "cancelled", label: "Cancelled" },
    { value: "failed", label: "Failed" },
  ];

  // Payment status options
  const paymentStatusOptions = [
    { value: "", label: "All Payment Statuses" },
    { value: "pending", label: "Pending" },
    { value: "paid", label: "Paid" },
    { value: "failed", label: "Failed" },
    { value: "refunded", label: "Refunded" },
  ];

  // Apply all filters including search to orders
  const applyFilters = (orders: Order[]) => {
    let filtered = [...orders];

    // Status filter
    if (selectedStatus) {
      filtered = filtered.filter((order) => order.status === selectedStatus);
    }

    // Payment status filter
    if (selectedPaymentStatus) {
      filtered = filtered.filter(
        (order) => order.payment_status === selectedPaymentStatus
      );
    }

    // Search filter - Client-side only
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (order) =>
          order.order_number.toLowerCase().includes(query) ||
          order.users.email.toLowerCase().includes(query) ||
          (order.users.first_name && order.users.first_name.toLowerCase().includes(query)) ||
          (order.users.last_name && order.users.last_name.toLowerCase().includes(query)) ||
          order.delivery_address.toLowerCase().includes(query) ||
          order.delivery_location.toLowerCase().includes(query) ||
          order.order_items.some(item => 
            item.product_name.toLowerCase().includes(query)
          )
      );
    }

    return filtered;
  };

  // Fetch all orders from API
  const fetchAllOrders = async () => {
    try {
      if (!token) return;

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      abortControllerRef.current = new AbortController();
      setLoading(true);

      const response = await fetch(
        process.env.NEXT_PUBLIC_API_BASE_URL + `/api/admin/orders?limit=1000`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            "User-Agent": "QuickMarket-Admin/1.0",
            Accept: "application/json",
            "ngrok-skip-browser-warning": "true",
          },
          signal: abortControllerRef.current.signal,
        }
      );

      const data = await response.json();

      if (data.success) {
        const orders = data.data || [];
        setAllOrders(orders);
        const filtered = applyFilters(orders);
        setFilteredOrders(filtered);
        setPagination({
          page: 1,
          limit: 20,
          total: filtered.length,
          totalPages: Math.ceil(filtered.length / 20),
        });
      } else {
        throw new Error(data.error || "Failed to fetch orders");
      }
    } catch (error: any) {
      if (error.name === 'AbortError') {
        console.log('Request was cancelled');
        return;
      }
      console.error("Error fetching orders:", error);
      addToast({
        type: "error",
        title: "Error",
        description: "Failed to load orders",
      });
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  };

  // Load initial data
  useEffect(() => {
    if (isLoggedIn) {
      fetchAllOrders();
    }
  }, [isLoggedIn]);

  // Apply filters when status, payment status, or search query changes
  useEffect(() => {
    if (allOrders.length > 0) {
      const filtered = applyFilters(allOrders);
      setFilteredOrders(filtered);
      setPagination({
        page: 1,
        limit: 20,
        total: filtered.length,
        totalPages: Math.ceil(filtered.length / 20),
      });
    }
  }, [selectedStatus, selectedPaymentStatus, searchQuery, allOrders]);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      setPagination(prev => ({ ...prev, page: newPage }));
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge className="bg-yellow-600 hover:bg-yellow-700">Pending</Badge>;
      case "confirmed":
        return <Badge className="bg-blue-600 hover:bg-blue-700">Confirmed</Badge>;
      case "processing":
        return <Badge className="bg-purple-600 hover:bg-purple-700">Processing</Badge>;
      case "packed":
        return <Badge className="bg-indigo-600 hover:bg-indigo-700">Packed</Badge>;
      case "out_for_delivery":
        return <Badge className="bg-orange-600 hover:bg-orange-700">Out for Delivery</Badge>;
      case "delivered":
        return <Badge className="bg-green-600 hover:bg-green-700">Delivered</Badge>;
      case "cancelled":
        return <Badge variant="default">Cancelled</Badge>;
      case "failed":
        return <Badge className="bg-red-600 hover:bg-red-700">Failed</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <ShoppingCart className="h-4 w-4" />;
      case "confirmed":
        return <CheckCircle className="h-4 w-4" />;
      case "processing":
        return <Package className="h-4 w-4" />;
      case "packed":
        return <Box className="h-4 w-4" />;
      case "out_for_delivery":
        return <Truck className="h-4 w-4" />;
      case "delivered":
        return <CheckCircle className="h-4 w-4" />;
      case "cancelled":
        return <X className="h-4 w-4" />;
      case "failed":
        return <AlertCircle className="h-4 w-4" />;
      default:
        return <Package className="h-4 w-4" />;
    }
  };

  const getPaymentStatusBadge = (paymentStatus: string) => {
    switch (paymentStatus) {
      case "paid":
        return <Badge className="bg-green-600 hover:bg-green-700">Paid</Badge>;
      case "pending":
        return <Badge className="bg-yellow-600 hover:bg-yellow-700">Pending</Badge>;
      case "failed":
        return <Badge variant="destructive">Failed</Badge>;
      case "refunded":
        return <Badge className="bg-gray-600 hover:bg-gray-700">Refunded</Badge>;
      default:
        return <Badge variant="secondary">{paymentStatus}</Badge>;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount: number) => {
    return `₦${amount.toLocaleString()}`;
  };

  // Optimistically update order status in local state
  const updateOrderStatusOptimistically = (orderId: string, newStatus: string) => {
    setAllOrders(prevOrders => 
      prevOrders.map(order => 
        order.id === orderId 
          ? { ...order, status: newStatus, updated_at: new Date().toISOString() }
          : order
      )
    );
  };

  // Update order status with optimistic updates
  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    const previousStatus = allOrders.find(order => order.id === orderId)?.status;
    
    // Optimistically update UI
    updateOrderStatusOptimistically(orderId, newStatus);
    setUpdatingStatus(orderId);

    try {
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

      if (!data.success) {
        // Revert optimistic update if API call fails
        updateOrderStatusOptimistically(orderId, previousStatus || 'pending');
        throw new Error(data.error || "Failed to update order status");
      }

      // Silent refresh to get updated data
      fetchAllOrders().catch(console.error);
      
      addToast({
        type: "success",
        title: "Success",
        description: "Order status updated successfully",
      });
    } catch (error: any) {
      console.error("Error updating order status:", error);
      addToast({
        type: "error",
        title: "Error",
        description: error.message || "Failed to update order status",
      });
    } finally {
      setUpdatingStatus(null);
    }
  };

  // Optimistically cancel order in local state
  const cancelOrderOptimistically = (orderId: string, reason: string) => {
    setAllOrders(prevOrders => 
      prevOrders.map(order => 
        order.id === orderId 
          ? { 
              ...order, 
              status: 'cancelled', 
              cancelled_reason: reason,
              cancelled_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            }
          : order
      )
    );
  };

  // Cancel order with optimistic updates
  const cancelOrder = async (orderId: string, reason: string) => {
    const previousStatus = allOrders.find(order => order.id === orderId)?.status;
    
    // Optimistically update UI
    cancelOrderOptimistically(orderId, reason);
    setCancellingOrder(orderId);

    try {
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

      if (!data.success) {
        // Revert optimistic update if API call fails
        updateOrderStatusOptimistically(orderId, previousStatus || 'pending');
        throw new Error(data.error || "Failed to cancel order");
      }

      // Silent refresh to get updated data
      fetchAllOrders().catch(console.error);
      
      addToast({
        type: "success",
        title: "Success",
        description: "Order cancelled successfully",
      });
      setShowCancelModal(false);
      setSelectedOrder(null);
    } catch (error: any) {
      console.error("Error cancelling order:", error);
      addToast({
        type: "error",
        title: "Error",
        description: error.message || "Failed to cancel order",
      });
    } finally {
      setCancellingOrder(null);
    }
  };

  // Get current page orders
  const getCurrentPageOrders = () => {
    const startIndex = (pagination.page - 1) * pagination.limit;
    const endIndex = startIndex + pagination.limit;
    return filteredOrders.slice(startIndex, endIndex);
  };

  const currentPageOrders = getCurrentPageOrders();

  // Check if order can be cancelled
  const canCancelOrder = (order: Order) => {
    return !['cancelled', 'delivered', 'failed'].includes(order.status);
  };

  // Check if order status can be updated
  const canUpdateStatus = (order: Order) => {
    return !['cancelled', 'delivered', 'failed'].includes(order.status);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header Section */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div className="mb-4 sm:mb-0">
              <h1 className="text-3xl font-bold text-gray-900">
                Orders Management
              </h1>
              <p className="text-gray-600 mt-1">
                Manage customer orders and delivery schedules
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Search and Filters Section */}
        <Card className="mb-8">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {/* Search Input */}
              <div className="md:col-span-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    type="text"
                    placeholder="Search by order number, customer name, email, address, product..."
                    value={searchQuery}
                    onChange={(e) => handleSearch(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              {/* Status Filter */}
              <div>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                >
                  {statusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Payment Status Filter */}
              <div>
                <select
                  value={selectedPaymentStatus}
                  onChange={(e) => setSelectedPaymentStatus(e.target.value)}
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                >
                  {paymentStatusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Active Filters */}
            <div className="flex flex-wrap gap-2 mt-4">
              {selectedStatus && (
                <Badge variant="secondary" className="flex items-center gap-1">
                  Status: {statusOptions.find(s => s.value === selectedStatus)?.label}
                  <button
                    onClick={() => setSelectedStatus("")}
                    className="ml-1 hover:text-red-500"
                  >
                    ×
                  </button>
                </Badge>
              )}
              {selectedPaymentStatus && (
                <Badge variant="secondary" className="flex items-center gap-1">
                  Payment: {paymentStatusOptions.find(p => p.value === selectedPaymentStatus)?.label}
                  <button
                    onClick={() => setSelectedPaymentStatus("")}
                    className="ml-1 hover:text-red-500"
                  >
                    ×
                  </button>
                </Badge>
              )}
              {searchQuery && (
                <Badge variant="secondary" className="flex items-center gap-1">
                  Search: {searchQuery}
                  <button
                    onClick={() => setSearchQuery("")}
                    className="ml-1 hover:text-red-500"
                  >
                    ×
                  </button>
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="bg-primary/10 p-3 rounded-lg mr-4">
                  <Package className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">
                    Total Orders
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    {allOrders.length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="bg-blue-100 p-3 rounded-lg mr-4">
                  <Truck className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Active</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {allOrders.filter((o) => 
                      ['pending', 'confirmed', 'processing', 'packed', 'out_for_delivery'].includes(o.status)
                    ).length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="bg-green-100 p-3 rounded-lg mr-4">
                  <CheckCircle className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Delivered</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {allOrders.filter((o) => o.status === "delivered").length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="bg-red-100 p-3 rounded-lg mr-4">
                  <X className="h-6 w-6 text-red-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Cancelled</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {allOrders.filter((o) => o.status === "cancelled").length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Orders List */}
        <div className="mb-8">
          {loading ? (
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-6">
                    <div className="flex justify-between items-start">
                      <div className="space-y-3">
                        <Skeleton className="h-6 w-48" />
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-4 w-24" />
                      </div>
                      <Skeleton className="h-8 w-24" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : currentPageOrders.length > 0 ? (
            <>
              <div className="space-y-4">
                {currentPageOrders.map((order) => (
                  <Card key={order.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                        {/* Order Info */}
                        <div className="flex-1">
                          <div className="flex items-center gap-4 mb-3">
                            <h3 className="font-semibold text-lg text-gray-900">
                              {order.order_number}
                            </h3>
                            <div className="flex items-center gap-2">
                              {getStatusIcon(order.status)}
                              {getStatusBadge(order.status)}
                            </div>
                            {getPaymentStatusBadge(order.payment_status)}
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4 text-gray-400" />
                              <span>
                                {order.users.first_name} {order.users.last_name}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-gray-400" />
                              <span>Delivery: {formatDate(order.delivery_date)}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <MapPin className="h-4 w-4 text-gray-400" />
                              <span className="truncate">
                                {order.delivery_points?.name || order.delivery_location}
                              </span>
                            </div>
                            <div className="text-right lg:text-left">
                              <span className="font-semibold text-gray-900">
                                {formatCurrency(order.grand_total)}
                              </span>
                            </div>
                          </div>

                          {/* Order Items Preview */}
                          <div className="mt-3">
                            <p className="text-sm text-gray-600">
                              Items: {order.order_items.slice(0, 3).map(item => `${item.product_name} (${item.quantity})`).join(', ')}
                              {order.order_items.length > 3 && ` and ${order.order_items.length - 3} more...`}
                            </p>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex flex-col sm:flex-row gap-2">
                          <Link href={`/admin/orders/${order.id}`}>
                            <Button variant="outline" size="sm" className="w-full sm:w-auto">
                              <Eye className="h-4 w-4 mr-2" />
                              View
                            </Button>
                          </Link>
                          
                          {canUpdateStatus(order) && (
                            <select
                              value={order.status}
                              onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                              disabled={updatingStatus === order.id}
                              className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                            >
                              {statusOptions
                                .filter(option => option.value !== "" && option.value !== 'cancelled' && option.value !== 'failed')
                                .map(option => (
                                  <option key={option.value} value={option.value}>
                                    {option.label}
                                  </option>
                                ))}
                            </select>
                          )}
                          
                          {canCancelOrder(order) && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedOrder(order);
                                setShowCancelModal(true);
                              }}
                              className="text-red-600 border-red-200 hover:bg-red-50 w-full sm:w-auto"
                            >
                              <X className="h-4 w-4 mr-2" />
                              Cancel
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="flex items-center justify-between mt-8">
                  <div className="text-sm text-gray-700">
                    Showing {(pagination.page - 1) * pagination.limit + 1} to{" "}
                    {Math.min(
                      pagination.page * pagination.limit,
                      filteredOrders.length
                    )}{" "}
                    of {filteredOrders.length} orders
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(pagination.page - 1)}
                      disabled={pagination.page === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Previous
                    </Button>
                    <div className="flex items-center space-x-1">
                      {Array.from(
                        { length: Math.min(5, pagination.totalPages) },
                        (_, i) => {
                          const pageNum = i + 1;
                          return (
                            <Button
                              key={pageNum}
                              variant={
                                pagination.page === pageNum
                                  ? "default"
                                  : "outline"
                              }
                              size="sm"
                              onClick={() => handlePageChange(pageNum)}
                              className="w-8 h-8 p-0"
                            >
                              {pageNum}
                            </Button>
                          );
                        }
                      )}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(pagination.page + 1)}
                      disabled={pagination.page === pagination.totalPages}
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <Card>
              <CardContent className="p-12 text-center">
                <div className="text-gray-400 mb-4">
                  <Package className="h-16 w-16 mx-auto mb-4" />
                  <p className="text-lg font-medium text-gray-900 mb-2">
                    No orders found
                  </p>
                  <p className="text-gray-600">
                    {searchQuery || selectedStatus || selectedPaymentStatus
                      ? "Try adjusting your search or filters"
                      : "No orders have been placed yet"}
                  </p>
                </div>
                {searchQuery || selectedStatus || selectedPaymentStatus ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedStatus("");
                      setSelectedPaymentStatus("");
                    }}
                  >
                    Clear Filters
                  </Button>
                ) : null}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Cancel Order Modal */}
      {showCancelModal && selectedOrder && (
        <div className="fixed inset-0 bg-white-700 bg-opacity-50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-md">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold mb-4">Cancel Order</h3>
              <p className="text-gray-600 mb-4">
                Are you sure you want to cancel order{" "}
                <strong>{selectedOrder.order_number}</strong>? This action cannot be undone.
              </p>
              <div className="flex gap-3 justify-end">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowCancelModal(false);
                    setSelectedOrder(null);
                  }}
                >
                  Keep Order
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => cancelOrder(selectedOrder.id, "Cancelled by admin")}
                  disabled={cancellingOrder === selectedOrder.id}
                >
                  {cancellingOrder === selectedOrder.id ? "Cancelling..." : "Cancel Order"}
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