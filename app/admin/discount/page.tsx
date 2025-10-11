"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import {
  Plus,
  Search,
  Filter,
  Edit,
  Trash2,
  Tag,
  Calendar,
  Users,
  MapPin,
  DollarSign,
  Percent,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";

// Types
interface Discount {
  id: string;
  code: string;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  valid_until: string;
  valid_from?: string;
  description?: string;
  min_order_amount?: number;
  max_uses?: number;
  times_used?: number;
  applies_to?: "all" | "subscription" | "pay_as_you_go";
  location_restriction?: string[];
  active: boolean;
  created_at: string;
  updated_at?: string;
  is_expired?: boolean;
  is_maxed_out?: boolean;
  can_be_used?: boolean;
  remaining_uses?: number | null;
}

interface DiscountFormData {
  code: string;
  discount_type: "percentage" | "fixed";
  discount_value: string;
  valid_until: string;
  description: string;
  min_order_amount: string;
  max_uses: string;
  applies_to: string;
  location_restriction: string[];
}

const LOCATIONS = [
  { value: "yaba", label: "Yaba" },
  { value: "lekki", label: "Lekki" },
  { value: "ikeja", label: "Ikeja" },
  { value: "surulere", label: "Surulere" },
];

const APPLIES_TO_OPTIONS = [
  { value: "all", label: "All Users" },
  { value: "subscription", label: "Subscription Only" },
  { value: "pay_as_you_go", label: "Pay-as-you-go Only" },
];

export default function AdminDiscountsPage() {
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterActive, setFilterActive] = useState<string>("all");
  const [filterExpired, setFilterExpired] = useState<string>("all");
  const [showModal, setShowModal] = useState(false);
  const [editingDiscount, setEditingDiscount] = useState<Discount | null>(null);

  const [formData, setFormData] = useState<DiscountFormData>({
    code: "",
    discount_type: "percentage",
    discount_value: "",
    valid_until: "",
    description: "",
    min_order_amount: "",
    max_uses: "",
    applies_to: "all",
    location_restriction: [],
  });

  const { toast } = useToast();

  const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api";

  // Get auth token - check multiple possible storage keys
  const getAuthToken = () => {
    return localStorage.getItem('auth_token') || 
           localStorage.getItem('token') ||
           null;
  };

  // Improved fetch function matching location modal pattern
  const fetchDiscounts = async () => {
    try {
      setLoading(true);
      const token = getAuthToken();

      if (!token) {
        toast({
          title: "Authentication Required",
          description: "Please log in to view discounts.",
          variant: "destructive",
        });
        setDiscounts([]);
        setLoading(false);
        return;
      }

      // Build query parameters
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (filterActive !== 'all') params.append('active', filterActive);
      if (filterExpired !== 'all') params.append('expired', filterExpired);

      const url = `${API_BASE_URL}/admin/discounts${params.toString() ? `?${params.toString()}` : ''}`;

      console.log("Fetching discounts from:", url);

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': '69420',
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          toast({
            title: "Authentication Failed",
            description: "Please log in again.",
            variant: "destructive",
          });
          setDiscounts([]);
          return;
        }
        
        const errorText = await response.text();
        console.error('Server response:', errorText);
        throw new Error(`Failed to fetch discounts (${response.status})`);
      }

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text();
        console.error('Non-JSON response received:', text.substring(0, 500));
        
        if (text.includes('ngrok') || text.includes('<!DOCTYPE html>')) {
          toast({
            title: "Connection Error",
            description: "Unable to connect to API. Please check your ngrok URL and ensure it's active.",
            variant: "destructive",
          });
        } else {
          toast({
            title: "Server Error",
            description: "Server returned invalid response. Please try again.",
            variant: "destructive",
          });
        }
        setDiscounts([]);
        return;
      }

      const data = await response.json();

      if (data.success) {
        setDiscounts(data.data || []);
        console.log(`Loaded ${data.data?.length || 0} discounts`);
      } else {
        throw new Error(data.message || "Failed to fetch discounts");
      }
    } catch (error) {
      console.error("Error fetching discounts:", error);
      
      if (error instanceof TypeError && error.message === 'Failed to fetch') {
        toast({
          title: "Network Error",
          description: "Unable to connect to server. Please check your connection.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Failed to fetch discounts",
          variant: "destructive",
        });
      }
      setDiscounts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDiscounts();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const token = getAuthToken();
      if (!token) {
        toast({
          title: "Authentication Required",
          description: "Please log in to manage discounts.",
          variant: "destructive",
        });
        return;
      }

      const url = editingDiscount
        ? `${API_BASE_URL}/admin/discounts/${editingDiscount.id}`
        : `${API_BASE_URL}/admin/discounts`;

      const method = editingDiscount ? "PUT" : "POST";

      const payload = {
        code: formData.code.toUpperCase(),
        discount_type: formData.discount_type,
        discount_value: parseFloat(formData.discount_value),
        valid_until: new Date(formData.valid_until).toISOString(),
        description: formData.description || null,
        min_order_amount: formData.min_order_amount
          ? parseFloat(formData.min_order_amount)
          : 0,
        max_uses: formData.max_uses ? parseInt(formData.max_uses) : null,
        applies_to: formData.applies_to,
        location_restriction:
          formData.location_restriction.length > 0
            ? formData.location_restriction
            : null,
      };

      console.log("Sending payload:", payload);

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
          'ngrok-skip-browser-warning': '69420',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to save discount (${response.status})`);
      }

      const data = await response.json();

      if (data.success) {
        toast({
          title: "Success",
          description: editingDiscount
            ? "Discount updated successfully"
            : "Discount created successfully",
        });
        setShowModal(false);
        resetForm();
        fetchDiscounts();
      } else {
        throw new Error(data.message || "Failed to save discount");
      }
    } catch (error) {
      console.error("Error saving discount:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save discount",
        variant: "destructive",
      });
    }
  };

  const handleToggleStatus = async (discount: Discount) => {
    try {
      const token = getAuthToken();
      if (!token) {
        toast({
          title: "Authentication Required",
          description: "Please log in to manage discounts.",
          variant: "destructive",
        });
        return;
      }

      const response = await fetch(
        `${API_BASE_URL}/admin/discounts/${discount.id}/toggle-status`,
        {
          method: "PATCH",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
            'ngrok-skip-browser-warning': '69420',
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to toggle status (${response.status})`);
      }

      const data = await response.json();
      if (data.success) {
        toast({
          title: "Success",
          description: `Discount ${discount.active ? "deactivated" : "activated"}`,
        });
        fetchDiscounts();
      } else {
        throw new Error(data.message || "Failed to toggle status");
      }
    } catch (error) {
      console.error("Error toggling status:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to toggle status",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this discount?")) return;

    try {
      const token = getAuthToken();
      if (!token) {
        toast({
          title: "Authentication Required",
          description: "Please log in to manage discounts.",
          variant: "destructive",
        });
        return;
      }

      const response = await fetch(`${API_BASE_URL}/admin/discounts/${id}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${token}`,
          'ngrok-skip-browser-warning': '69420',
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to delete discount (${response.status})`);
      }

      const data = await response.json();
      if (data.success) {
        toast({
          title: "Success",
          description: "Discount deleted successfully",
        });
        fetchDiscounts();
      } else {
        throw new Error(data.message || "Failed to delete discount");
      }
    } catch (error) {
      console.error("Error deleting discount:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete discount",
        variant: "destructive",
      });
    }
  };

  const handleEdit = (discount: Discount) => {
    setEditingDiscount(discount);
    setFormData({
      code: discount.code,
      discount_type: discount.discount_type,
      discount_value: discount.discount_value.toString(),
      valid_until: discount.valid_until.split("T")[0],
      description: discount.description || "",
      min_order_amount: discount.min_order_amount?.toString() || "",
      max_uses: discount.max_uses?.toString() || "",
      applies_to: discount.applies_to || "all",
      location_restriction: discount.location_restriction || [],
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      code: "",
      discount_type: "percentage",
      discount_value: "",
      valid_until: "",
      description: "",
      min_order_amount: "",
      max_uses: "",
      applies_to: "all",
      location_restriction: [],
    });
    setEditingDiscount(null);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-NG", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const getDiscountBadge = (discount: Discount) => {
    if (discount.is_expired) {
      return <Badge variant="destructive">Expired</Badge>;
    }
    if (discount.is_maxed_out) {
      return <Badge variant="secondary">Max Uses</Badge>;
    }
    if (!discount.active) {
      return <Badge variant="outline">Inactive</Badge>;
    }
    return <Badge variant="default">Active</Badge>;
  };

  const getRemainingUses = (discount: Discount) => {
    if (!discount.max_uses) return null;
    return discount.max_uses - (discount.times_used || 0);
  };

  const filteredDiscounts = discounts.filter(discount =>
    discount.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    discount.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="container mx-auto p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">
            Discount Management
          </h1>
          <p className="text-muted-foreground">
            Create and manage discount codes
          </p>
        </div>
        <Button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="w-full sm:w-auto"
        >
          <Plus className="w-4 h-4 mr-2" />
          Create Discount
        </Button>
      </div>

      <Card>
        <CardContent className="p-4 sm:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by code..."
                className="pl-9"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <select
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
              value={filterActive}
              onChange={(e) => setFilterActive(e.target.value)}
            >
              <option value="all">All Status</option>
              <option value="true">Active Only</option>
              <option value="false">Inactive Only</option>
            </select>

            <select
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
              value={filterExpired}
              onChange={(e) => setFilterExpired(e.target.value)}
            >
              <option value="all">All Dates</option>
              <option value="false">Valid Only</option>
              <option value="true">Expired Only</option>
            </select>

            <Button
              onClick={fetchDiscounts}
              variant="outline"
              className="w-full"
            >
              <Filter className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <Card>
          <CardContent className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <p className="mt-2 text-muted-foreground">Loading discounts...</p>
          </CardContent>
        </Card>
      ) : filteredDiscounts.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <Tag className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold">No discounts found</h3>
            <p className="text-muted-foreground mt-2">
              {searchTerm || filterActive !== "all" || filterExpired !== "all"
                ? "Try adjusting your filters"
                : "Create your first discount code to get started"}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDiscounts.map((discount) => (
            <Card
              key={discount.id}
              className="hover:shadow-lg transition-shadow"
            >
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-xl font-mono">
                      {discount.code}
                    </CardTitle>
                    <CardDescription className="mt-1 line-clamp-2">
                      {discount.description || "No description"}
                    </CardDescription>
                  </div>
                  {getDiscountBadge(discount)}
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Discount</span>
                  <Badge variant="secondary" className="text-sm">
                    {discount.discount_type === "percentage" ? (
                      <Percent className="w-3 h-3 mr-1" />
                    ) : (
                      <DollarSign className="w-3 h-3 mr-1" />
                    )}
                    {discount.discount_type === "percentage"
                      ? `${discount.discount_value}% OFF`
                      : `${formatCurrency(discount.discount_value)} OFF`}
                  </Badge>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Valid Until</span>
                  <div className="flex items-center text-sm text-muted-foreground">
                    <Calendar className="w-3 h-3 mr-1" />
                    {formatDate(discount.valid_until)}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Usage</span>
                  <span className="text-sm">
                    {discount.times_used || 0}
                    {discount.max_uses && ` / ${discount.max_uses}`}
                  </span>
                </div>

                {discount.max_uses && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Remaining</span>
                    <span className="text-sm">
                      {getRemainingUses(discount)}
                    </span>
                  </div>
                )}

                {(discount.min_order_amount ||
                  discount.location_restriction ||
                  discount.applies_to !== "all") && (
                  <div className="space-y-2">
                    <Separator />
                    <div className="space-y-1">
                      {discount.min_order_amount &&
                        discount.min_order_amount > 0 && (
                          <div className="flex justify-between text-xs">
                            <span>Min Order:</span>
                            <span>
                              {formatCurrency(discount.min_order_amount)}
                            </span>
                          </div>
                        )}
                      {discount.location_restriction &&
                        discount.location_restriction.length > 0 && (
                          <div className="flex items-center justify-between text-xs">
                            <span>Locations:</span>
                            <div className="flex items-center">
                              <MapPin className="w-3 h-3 mr-1" />
                              <span>
                                {discount.location_restriction.length}
                              </span>
                            </div>
                          </div>
                        )}
                      {discount.applies_to !== "all" && (
                        <div className="flex items-center justify-between text-xs">
                          <span>Applies To:</span>
                          <div className="flex items-center">
                            <Users className="w-3 h-3 mr-1" />
                            <span>{discount.applies_to}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex gap-2 pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => handleEdit(discount)}
                  >
                    <Edit className="w-3 h-3 mr-1" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleToggleStatus(discount)}
                  >
                    {discount.active ? (
                      <ToggleRight className="w-3 h-3 text-green-600" />
                    ) : (
                      <ToggleLeft className="w-3 h-3 text-gray-400" />
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(discount.id)}
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <CardTitle>
                {editingDiscount ? "Edit Discount" : "Create New Discount"}
              </CardTitle>
              <CardDescription>
                {editingDiscount
                  ? "Update discount details"
                  : "Create a new discount code"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <Label htmlFor="code">Discount Code *</Label>
                    <Input
                      id="code"
                      placeholder="SUMMER25"
                      value={formData.code}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          code: e.target.value.toUpperCase(),
                        })
                      }
                      required
                      disabled={!!editingDiscount}
                    />
                  </div>

                  <div>
                    <Label htmlFor="discount_type">Discount Type *</Label>
                    <select
                      id="discount_type"
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                      value={formData.discount_type}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          discount_type: e.target.value as
                            | "percentage"
                            | "fixed",
                        })
                      }
                      required
                    >
                      <option value="percentage">Percentage (%)</option>
                      <option value="fixed">Fixed Amount (₦)</option>
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="discount_value">Discount Value *</Label>
                    <Input
                      id="discount_value"
                      type="number"
                      placeholder={
                        formData.discount_type === "percentage" ? "10" : "1000"
                      }
                      value={formData.discount_value}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          discount_value: e.target.value,
                        })
                      }
                      min="0"
                      max={
                        formData.discount_type === "percentage"
                          ? "100"
                          : undefined
                      }
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="valid_until">Valid Until *</Label>
                    <Input
                      id="valid_until"
                      type="date"
                      value={formData.valid_until}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          valid_until: e.target.value,
                        })
                      }
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="max_uses">Max Uses (Optional)</Label>
                    <Input
                      id="max_uses"
                      type="number"
                      placeholder="Unlimited"
                      value={formData.max_uses}
                      onChange={(e) =>
                        setFormData({ ...formData, max_uses: e.target.value })
                      }
                      min="1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="min_order_amount">
                      Min Order Amount (₦)
                    </Label>
                    <Input
                      id="min_order_amount"
                      type="number"
                      placeholder="0"
                      value={formData.min_order_amount}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          min_order_amount: e.target.value,
                        })
                      }
                      min="0"
                    />
                  </div>

                  <div>
                    <Label htmlFor="applies_to">Applies To</Label>
                    <select
                      id="applies_to"
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                      value={formData.applies_to}
                      onChange={(e) =>
                        setFormData({ ...formData, applies_to: e.target.value })
                      }
                    >
                      {APPLIES_TO_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <Label>Location Restrictions (Optional)</Label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
                      {LOCATIONS.map((location) => (
                        <label
                          key={location.value}
                          className="flex items-center space-x-2"
                        >
                          <input
                            type="checkbox"
                            className="rounded border-gray-300"
                            checked={formData.location_restriction.includes(
                              location.value
                            )}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setFormData({
                                  ...formData,
                                  location_restriction: [
                                    ...formData.location_restriction,
                                    location.value,
                                  ],
                                });
                              } else {
                                setFormData({
                                  ...formData,
                                  location_restriction:
                                    formData.location_restriction.filter(
                                      (l) => l !== location.value
                                    ),
                                });
                              }
                            }}
                          />
                          <span className="text-sm">{location.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <Label htmlFor="description">Description</Label>
                    <textarea
                      id="description"
                      className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                      placeholder="Describe this discount..."
                      value={formData.description}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          description: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="flex gap-3 justify-end pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowModal(false);
                      resetForm();
                    }}
                  >
                    Cancel
                  </Button>
                  <Button type="submit">
                    {editingDiscount ? "Update" : "Create"} Discount
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}