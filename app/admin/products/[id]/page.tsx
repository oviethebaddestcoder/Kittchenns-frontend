"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { ToastContainer } from "@/components/ui/toast";
import { 
  ArrowLeft, 
  Edit, 
  Package, 
  Trash2,
  ShoppingCart,
  Truck,
  Weight,
  Zap,
  Plus,
  X,
  Check,
  X as XIcon
} from "lucide-react";
import Link from "next/link";
import { useAdminData } from "@/hooks/use-admin";
import { Badge } from "@/components/ui/badge";

interface ProductPurchaseOption {
  id: string;
  price: number;
  grinding_fee: number;
  is_available: boolean;
  display_order: number;
  measurement_units: {
    id: string;
    name: string;
    display_name: string;
    category_type: string;
    display_order: number;
    conversion_factor: number;
    is_active: boolean;
  };
  measurement_unit_id: string;
}

interface Product {
  id: string;
  name: string;
  slug: string;
  category_id: string | null;
  short_description: string;
  long_description: string | null;
  origin_source: string | null;
  delivery_fee: number;
  unit: string;
  stock_quantity: number;
  availability_status: string;
  main_image_url: string | null;
  gallery_images: string[];
  active: boolean;
  featured: boolean;
  is_heavy: boolean;
  supports_grinding: boolean;
  created_at: string;
  updated_at: string;
  category_type: string | null;
  categories: {
    name: string;
    slug: string;
  } | null;
  product_purchase_options: ProductPurchaseOption[];
}

// Measurement units data
const MEASUREMENT_UNITS = [
  // Millet category
  { id: '4c4259c2-1a87-4a8b-bd85-e1e7f9e5a06b', name: 'paint', displayName: '1 Paint', categoryType: 'millet', conversionFactor: '1.00', isActive: true, displayOrder: 1 },
  { id: '0b23044d-b438-4a5d-9ed2-5dba9705dc75', name: '2paint', displayName: '2 Paints', categoryType: 'millet', conversionFactor: '1.00', isActive: true, displayOrder: 2 },
  { id: 'fdd1027f-09e9-421e-ac51-95b170754d95', name: '3paint', displayName: '3 Paints', categoryType: 'millet', conversionFactor: '1.00', isActive: true, displayOrder: 3 },
  
  // Egg category
  { id: 'f3ff8fa9-3f74-4548-b6fc-8eeab38e4138', name: 'piece', displayName: 'Piece', categoryType: 'egg', conversionFactor: '1.00', isActive: true, displayOrder: 1 },
  { id: '1c529ac7-2b8b-45de-b8a1-59a000f00d59', name: 'half_crate', displayName: 'Half Crate', categoryType: 'egg', conversionFactor: '1.00', isActive: true, displayOrder: 2 },
  { id: '27b27c83-8277-4477-9baa-2c0f653059ba', name: 'full_crate', displayName: 'Full Crate', categoryType: 'egg', conversionFactor: '1.00', isActive: true, displayOrder: 3 },
  
  // Poultry/Fish category
  { id: 'bea29877-bbeb-4229-aa17-d35984603213', name: 'half_carton', displayName: 'Half Carton', categoryType: 'poultry_fish', conversionFactor: '1.00', isActive: true, displayOrder: 1 },
  { id: '2cdee469-fc47-42c6-b994-9805aa840383', name: 'full_carton', displayName: 'Full Carton', categoryType: 'poultry_fish', conversionFactor: '1.00', isActive: true, displayOrder: 2 },
  
  // Yam category
  { id: 'fa479854-450a-4ed9-8ac0-782346590dc8', name: 'tuber', displayName: '1 Tuber', categoryType: 'yam', conversionFactor: '1.00', isActive: true, displayOrder: 1 },
  { id: '8993c153-8d31-4138-a800-b06afde9e3f6', name: '2tuber', displayName: '2 Tubers', categoryType: 'yam', conversionFactor: '1.00', isActive: true, displayOrder: 2 },
  { id: '52e3c589-7711-4a97-a2e3-a18ab4b7763c', name: '3tuber', displayName: '3 Tubers', categoryType: 'yam', conversionFactor: '1.00', isActive: true, displayOrder: 3 },
  
  // Grains category
  { id: '5f816bce-1bb0-4923-8a51-9eb8ed21b62f', name: 'paint', displayName: '1 Paint', categoryType: 'grains', conversionFactor: '1.00', isActive: true, displayOrder: 1 },
  { id: 'a6ad8a5f-d6bc-46ad-b7d8-67296efbbe98', name: '2paint', displayName: '2 Paints', categoryType: 'grains', conversionFactor: '1.00', isActive: true, displayOrder: 2 },
  { id: 'db73891c-711a-49d6-b367-b52a6acc6a63', name: '3paint', displayName: '3 Paints', categoryType: 'grains', conversionFactor: '1.00', isActive: true, displayOrder: 3 },
  { id: 'a491f1af-deef-4767-a710-58dc55219e8c', name: 'half_bag', displayName: 'Half Bag', categoryType: 'grains', conversionFactor: '1.00', isActive: true, displayOrder: 4 },
  { id: '576894b7-c374-44ed-a9c9-4af8f20dd186', name: 'full_bag', displayName: 'Full Bag', categoryType: 'grains', conversionFactor: '1.00', isActive: true, displayOrder: 5 },
  
  // Vegetable category
  { id: 'a11a04e5-92bc-43f4-8907-c7e27a83a357', name: 'bunch', displayName: '1 Bunch', categoryType: 'vegetable', conversionFactor: '1.00', isActive: true, displayOrder: 1 },
  { id: '91aa9c35-553e-4bd3-899f-9d47a1f85a2a', name: '2bunch', displayName: '2 Bunches', categoryType: 'vegetable', conversionFactor: '1.00', isActive: true, displayOrder: 2 },
  { id: '60411851-c5ca-4a5c-84d1-a1bee9d7270f', name: '3bunch', displayName: '3 Bunches', categoryType: 'vegetable', conversionFactor: '1.00', isActive: true, displayOrder: 3 },
  
  // Canned category
  { id: 'eb4b7c7a-c5e9-41d5-91bc-751e86489f86', name: '250ml', displayName: '250ml', categoryType: 'canned', conversionFactor: '1.00', isActive: true, displayOrder: 1 },
  { id: 'f68b8bc4-93cc-4cbd-9aed-c69caf209f40', name: '500ml', displayName: '500ml', categoryType: 'canned', conversionFactor: '1.00', isActive: true, displayOrder: 2 },
  { id: 'e7fd36ed-ce56-4514-b4dd-b64c6e9d0532', name: '1l', displayName: '1 Liter', categoryType: 'canned', conversionFactor: '1.00', isActive: true, displayOrder: 3 },
  { id: '9c9ef58c-e9f2-41fe-a6fd-92338c31fc71', name: '2l', displayName: '2 Liters', categoryType: 'canned', conversionFactor: '1.00', isActive: true, displayOrder: 4 },
  { id: '59276402-5757-4f4c-9aa4-985405d0dcf5', name: '5l', displayName: '5 Liters', categoryType: 'canned', conversionFactor: '1.00', isActive: true, displayOrder: 5 },
  
  // Fruit category
  { id: 'c7b8d26a-b3ce-48d5-ae14-f934c1d2da24', name: 'price_only', displayName: 'Price', categoryType: 'fruit', conversionFactor: '1.00', isActive: true, displayOrder: 1 },
];

export default function ProductDetailPage() {
  const router = useRouter();
  const params = useParams();
  const productId = params.id as string;
  const { toasts, addToast, removeToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showUpdateForm, setShowUpdateForm] = useState(false);
  const [showPurchaseOptionsForm, setShowPurchaseOptionsForm] = useState(false);
  const [product, setProduct] = useState<Product | null>(null);
  const { token } = useAdminData();

  const [categories] = useState([
    {
      id: "6c3d7ab6-af32-476d-a56d-1e886e815187",
      name: "Spices",
      category_type: "spices"
    },
    {
      id: "92fd5026-6b71-4ec4-a74f-65860dce1ca3",
      name: "Pasta",
      category_type: "pasta"
    },
    {
      id: "bad05684-d50c-4b95-93fe-eb1427825c5e",
      name: "Proteins",
      category_type: "poultry_fish"
    },
    {
      id: "efbd58d3-db2e-45d3-9bcb-fc82cb44f6fc",
      name: "Vegetables",
      category_type: "vegetable"
    },
    {
      id: "f96d50c6-3af4-4148-8353-7999d23687ce",
      name: "Oils",
      category_type: "canned"
    },
    {
      id: "grains-cat",
      name: "Grains",
      category_type: "grains"
    },
    {
      id: "millet-cat",
      name: "Millet",
      category_type: "millet"
    },
    {
      id: "egg-cat",
      name: "Eggs",
      category_type: "egg"
    },
    {
      id: "yam-cat",
      name: "Yam",
      category_type: "yam"
    },
    {
      id: "fruit-cat",
      name: "Fruits",
      category_type: "fruit"
    },
  ]);

  // Form state for update
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    category_id: "",
    short_description: "",
    long_description: "",
    origin_source: "",
    delivery_fee: "",
    unit: "piece",
    stock_quantity: "",
    availability_status: "available",
    main_image_url: "",
    gallery_images: [""],
    active: true,
    featured: false,
    is_heavy: false,
    supports_grinding: false,
  });

  // Purchase options form state
  const [purchaseOptions, setPurchaseOptions] = useState<ProductPurchaseOption[]>([]);

  // Get measurement units by category type
  const getMeasurementUnitsByCategory = (categoryType: string) => {
    return MEASUREMENT_UNITS
      .filter(unit => unit.categoryType === categoryType && unit.isActive)
      .sort((a, b) => a.displayOrder - b.displayOrder);
  };

  // Fetch product details
  const fetchProduct = async () => {
    try {
      setLoading(true);
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/products/${productId}`,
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
        const productData = data.data;
        setProduct(productData);
        
        // Pre-fill form data for update
        setFormData({
          name: productData.name || "",
          slug: productData.slug || "",
          category_id: productData.category_id || "",
          short_description: productData.short_description || "",
          long_description: productData.long_description || "",
          origin_source: productData.origin_source || "",
          delivery_fee: productData.delivery_fee?.toString() || "0",
          unit: productData.unit || "piece",
          stock_quantity: productData.stock_quantity?.toString() || "0",
          availability_status: productData.availability_status || "available",
          main_image_url: productData.main_image_url || "",
          gallery_images: productData.gallery_images || [""],
          active: productData.active ?? true,
          featured: productData.featured ?? false,
          is_heavy: productData.is_heavy ?? false,
          supports_grinding: productData.supports_grinding ?? false,
        });

        // Set purchase options
        setPurchaseOptions(productData.product_purchase_options || []);
      } else {
        throw new Error(data.error || "Failed to fetch product");
      }
    } catch (error) {
      console.error("Error fetching product:", error);
      addToast({
        type: "error",
        title: "Error",
        description: "Failed to load product details",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (productId && token) {
      fetchProduct();
    }
  }, [productId, token]);

  // Generate slug from name
  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "");
  };

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));

    // Auto-generate slug when name changes
    if (field === "name") {
      setFormData((prev) => ({
        ...prev,
        slug: generateSlug(value as string),
      }));
    }
  };

  const addGalleryImage = () => {
    setFormData((prev) => ({
      ...prev,
      gallery_images: [...prev.gallery_images, ""],
    }));
  };

  const removeGalleryImage = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      gallery_images: prev.gallery_images.filter((_, i) => i !== index),
    }));
  };

  const handleGalleryImageChange = (index: number, value: string) => {
    setFormData((prev) => ({
      ...prev,
      gallery_images: prev.gallery_images.map((img, i) =>
        i === index ? value : img
      ),
    }));
  };

  // Purchase Options Functions
  const addPurchaseOption = () => {
    const selectedCategory = categories.find(cat => cat.id === formData.category_id);
    const measurementUnits = selectedCategory ? getMeasurementUnitsByCategory(selectedCategory.category_type) : [];
    
    if (measurementUnits.length === 0) {
      addToast({
        type: "error",
        title: "Error",
        description: "Please select a category first to add purchase options",
      });
      return;
    }

    const nextDisplayOrder = purchaseOptions.length > 0 
      ? Math.max(...purchaseOptions.map(opt => opt.display_order)) + 1 
      : 1;

    setPurchaseOptions(prev => [
      ...prev,
      {
        id: `new-${Date.now()}`,
        measurement_unit_id: measurementUnits[0]?.id || "",
        price: 0,
        grinding_fee: 0,
        is_available: true,
        display_order: nextDisplayOrder,
        measurement_units: measurementUnits[0]
          ? {
              id: measurementUnits[0].id,
              name: measurementUnits[0].name,
              display_name: measurementUnits[0].displayName,
              category_type: measurementUnits[0].categoryType,
              display_order: measurementUnits[0].displayOrder,
              conversion_factor: Number(measurementUnits[0].conversionFactor),
              is_active: measurementUnits[0].isActive,
            }
          : {
              id: "",
              name: "",
              display_name: "",
              category_type: "",
              display_order: 0,
              conversion_factor: 1,
              is_active: true,
            }
      },
    ]);
  };

  const updatePurchaseOption = (index: number, field: string, value: any) => {
    setPurchaseOptions(prev =>
      prev.map((option, i) =>
        i === index ? { ...option, [field]: value } : option
      )
    );
  };

  const removePurchaseOption = (index: number) => {
    setPurchaseOptions(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdating(true);

    try {
      const payload = {
        name: formData.name,
        slug: formData.slug,
        category_id: formData.category_id,
        short_description: formData.short_description,
        long_description: formData.long_description,
        origin_source: formData.origin_source,
        delivery_fee: parseFloat(formData.delivery_fee),
        unit: formData.unit,
        stock_quantity: parseInt(formData.stock_quantity),
        availability_status: formData.availability_status,
        main_image_url: formData.main_image_url,
        gallery_images: formData.gallery_images.filter((img) => img.trim() !== ""),
        active: formData.active,
        featured: formData.featured,
        is_heavy: formData.is_heavy,
        supports_grinding: formData.supports_grinding,
      };

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/products/${productId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (response.ok) {
        addToast({
          type: "success",
          title: "Success!",
          description: "Product updated successfully",
        });
        setShowUpdateForm(false);
        fetchProduct(); // Refresh product data
      } else {
        throw new Error(data.error || "Failed to update product");
      }
    } catch (error) {
      console.error("Error updating product:", error);
      addToast({
        type: "error",
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to update product",
      });
    } finally {
      setUpdating(false);
    }
  };

  const handlePurchaseOptionsUpdate = async () => {
    setUpdating(true);

    try {
      // Filter out any options without measurement unit
      const validOptions = purchaseOptions.filter(option => 
        option.measurement_unit_id && option.measurement_unit_id.trim() !== ""
      );

      const payload = {
        purchase_options: validOptions.map(option => ({
          id: option.id.startsWith('new-') ? undefined : option.id,
          measurement_unit_id: option.measurement_unit_id,
          price: Number(option.price),
          grinding_fee: Number(option.grinding_fee),
          is_available: option.is_available,
          display_order: Number(option.display_order),
        }))
      };

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/products/${productId}/purchase-options`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (response.ok) {
        addToast({
          type: "success",
          title: "Success!",
          description: "Purchase options updated successfully",
        });
        setShowPurchaseOptionsForm(false);
        fetchProduct(); // Refresh product data
      } else {
        throw new Error(data.error || "Failed to update purchase options");
      }
    } catch (error) {
      console.error("Error updating purchase options:", error);
      addToast({
        type: "error",
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to update purchase options",
      });
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this product? This action cannot be undone.")) {
      return;
    }

    setDeleting(true);

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/products/${productId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const data = await response.json();

      if (response.ok) {
        addToast({
          type: "success",
          title: "Success!",
          description: "Product deleted successfully",
        });
        router.push("/admin/products");
      } else {
        throw new Error(data.error || "Failed to delete product");
      }
    } catch (error) {
      console.error("Error deleting product:", error);
      addToast({
        type: "error",
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to delete product",
      });
    } finally {
      setDeleting(false);
    }
  };

  const getAvailabilityBadge = (status: string) => {
    switch (status) {
      case "available":
        return <Badge className="bg-green-600">Available</Badge>;
      case "out_of_stock":
        return <Badge variant="destructive">Out of Stock</Badge>;
      case "seasonal":
        return <Badge className="bg-yellow-600">Seasonal</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getMinPrice = (product: Product) => {
    if (product.product_purchase_options && product.product_purchase_options.length > 0) {
      const availableOptions = product.product_purchase_options.filter(option => option.is_available);
      if (availableOptions.length > 0) {
        return Math.min(...availableOptions.map((option) => option.price));
      }
    }
    return 0;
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

  const getStatusIcon = (status: boolean) => {
    return status ? (
      <Check className="h-4 w-4 text-green-600" />
    ) : (
      <XIcon className="h-4 w-4 text-red-600" />
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading product details...</p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">Product Not Found</h2>
          <p className="text-gray-600 mb-4">The product you're looking for doesn't exist.</p>
          <Link href="/admin/products">
            <Button>Back to Products</Button>
          </Link>
        </div>
      </div>
    );
  }

  const selectedCategory = categories.find(cat => cat.id === formData.category_id);
  const measurementUnits = selectedCategory ? getMeasurementUnitsByCategory(selectedCategory.category_type) : [];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link href="/admin/products">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Products
                </Button>
              </Link>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">{product.name}</h1>
                <p className="text-gray-600 mt-1">Product Details</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Button 
                onClick={() => setShowPurchaseOptionsForm(!showPurchaseOptionsForm)}
                variant="outline"
              >
                <ShoppingCart className="h-4 w-4 mr-2" />
                {showPurchaseOptionsForm ? "Cancel Edit Options" : "Edit Purchase Options"}
              </Button>
              <Button 
                onClick={() => setShowUpdateForm(!showUpdateForm)}
                className="bg-primary hover:bg-primary/90"
              >
                <Edit className="h-4 w-4 mr-2" />
                {showUpdateForm ? "Cancel Update" : "Update Product"}
              </Button>
              <Button 
                onClick={handleDelete}
                variant="destructive"
                disabled={deleting}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                {deleting ? "Deleting..." : "Delete"}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {showPurchaseOptionsForm ? (
          // Purchase Options Edit Form
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Purchase Options</CardTitle>
                    <CardDescription>
                      Manage product purchase options and pricing
                    </CardDescription>
                  </div>
                  <Button 
                    onClick={addPurchaseOption}
                    size="sm"
                    disabled={!formData.category_id}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Option
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {!formData.category_id && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                    <p className="text-yellow-800 text-sm">
                      Please select a category in the product form to see available measurement units.
                    </p>
                  </div>
                )}

                {purchaseOptions.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <ShoppingCart className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p>No purchase options added yet</p>
                    <p className="text-sm">Add your first purchase option to get started</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {purchaseOptions.map((option, index) => (
                      <Card key={option.id} className="p-4">
                        <div className="flex items-start justify-between mb-4">
                          <h4 className="font-semibold">Purchase Option {index + 1}</h4>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removePurchaseOption(index)}
                          >
                            <X className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                          <div className="space-y-2">
                            <Label>Measurement Unit *</Label>
                            <Select
                              value={option.measurement_unit_id}
                              onValueChange={(value) => {
                                const selectedUnit = measurementUnits.find(unit => unit.id === value);
                                updatePurchaseOption(index, "measurement_unit_id", value);
                                if (selectedUnit) {
                                  updatePurchaseOption(index, "measurement_units", selectedUnit);
                                }
                              }}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select unit" />
                              </SelectTrigger>
                              <SelectContent>
                                {measurementUnits.map((unit) => (
                                  <SelectItem key={unit.id} value={unit.id}>
                                    {unit.displayName}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <Label>Price (₦) *</Label>
                            <Input
                              type="number"
                              value={option.price}
                              onChange={(e) => updatePurchaseOption(index, "price", parseFloat(e.target.value))}
                              placeholder="0.00"
                              step="0.01"
                              required
                            />
                          </div>

                          <div className="space-y-2">
                            <Label>Grinding Fee (₦)</Label>
                            <Input
                              type="number"
                              value={option.grinding_fee}
                              onChange={(e) => updatePurchaseOption(index, "grinding_fee", parseFloat(e.target.value))}
                              placeholder="0.00"
                              step="0.01"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label>Display Order</Label>
                            <Input
                              type="number"
                              value={option.display_order}
                              onChange={(e) => updatePurchaseOption(index, "display_order", parseInt(e.target.value))}
                              min="1"
                            />
                          </div>
                        </div>

                        <div className="flex items-center space-x-2 mt-4">
                          <Switch
                            checked={option.is_available}
                            onCheckedChange={(checked) => updatePurchaseOption(index, "is_available", checked)}
                          />
                          <Label>Available for purchase</Label>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex gap-3">
                  <Button
                    onClick={handlePurchaseOptionsUpdate}
                    className="flex-1 bg-primary hover:bg-primary/90"
                    disabled={updating || purchaseOptions.length === 0}
                  >
                    {updating ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                        Updating Options...
                      </>
                    ) : (
                      "Update Purchase Options"
                    )}
                  </Button>
                  <Button
                    onClick={() => setShowPurchaseOptionsForm(false)}
                    variant="outline"
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : showUpdateForm ? (
          // Product Update Form
          <form onSubmit={handleUpdate}>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column - Basic Information */}
              <div className="lg:col-span-2 space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Basic Information</CardTitle>
                    <CardDescription>
                      Update the basic details of your product
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">Product Name *</Label>
                        <Input
                          id="name"
                          value={formData.name}
                          onChange={(e) => handleInputChange("name", e.target.value)}
                          placeholder="Enter product name"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="slug">Slug *</Label>
                        <Input
                          id="slug"
                          value={formData.slug}
                          onChange={(e) => handleInputChange("slug", e.target.value)}
                          placeholder="product-slug"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="category_id">Category *</Label>
                      <Select
                        value={formData.category_id}
                        onValueChange={(value) => handleInputChange("category_id", value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map((category) => (
                            <SelectItem key={category.id} value={category.id}>
                              {category.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="short_description">Short Description *</Label>
                      <Textarea
                        id="short_description"
                        value={formData.short_description}
                        onChange={(e) => handleInputChange("short_description", e.target.value)}
                        placeholder="Brief description of the product"
                        rows={3}
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="long_description">Long Description</Label>
                      <Textarea
                        id="long_description"
                        value={formData.long_description || ""}
                        onChange={(e) => handleInputChange("long_description", e.target.value)}
                        placeholder="Detailed description of the product"
                        rows={5}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="origin_source">Origin/Source</Label>
                      <Input
                        id="origin_source"
                        value={formData.origin_source}
                        onChange={(e) => handleInputChange("origin_source", e.target.value)}
                        placeholder="Where the product comes from"
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Pricing & Inventory */}
                <Card>
                  <CardHeader>
                    <CardTitle>Pricing & Inventory</CardTitle>
                    <CardDescription>
                      Manage product pricing, stock, and availability
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="delivery_fee">Delivery Fee (₦)</Label>
                        <Input
                          id="delivery_fee"
                          type="number"
                          value={formData.delivery_fee}
                          onChange={(e) => handleInputChange("delivery_fee", e.target.value)}
                          placeholder="0.00"
                          step="0.01"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="stock_quantity">Stock Quantity</Label>
                        <Input
                          id="stock_quantity"
                          type="number"
                          value={formData.stock_quantity}
                          onChange={(e) => handleInputChange("stock_quantity", e.target.value)}
                          placeholder="0"
                          min="0"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="availability_status">Availability Status</Label>
                        <Select
                          value={formData.availability_status}
                          onValueChange={(value) => handleInputChange("availability_status", value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="available">Available</SelectItem>
                            <SelectItem value="out_of_stock">Out of Stock</SelectItem>
                            <SelectItem value="seasonal">Seasonal</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="unit">Unit</Label>
                        <Input
                          id="unit"
                          value={formData.unit}
                          onChange={(e) => handleInputChange("unit", e.target.value)}
                          placeholder="piece, kg, etc."
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Images */}
                <Card>
                  <CardHeader>
                    <CardTitle>Product Images</CardTitle>
                    <CardDescription>
                      Add product main image and gallery images
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="main_image_url">Main Image URL</Label>
                      <Input
                        id="main_image_url"
                        value={formData.main_image_url}
                        onChange={(e) => handleInputChange("main_image_url", e.target.value)}
                        placeholder="https://example.com/image.jpg"
                      />
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label>Gallery Images</Label>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={addGalleryImage}
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Add Image
                        </Button>
                      </div>
                      {formData.gallery_images.map((image, index) => (
                        <div key={index} className="flex gap-2">
                          <Input
                            value={image}
                            onChange={(e) => handleGalleryImageChange(index, e.target.value)}
                            placeholder="https://example.com/gallery-image.jpg"
                          />
                          {formData.gallery_images.length > 1 && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => removeGalleryImage(index)}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Right Column - Settings & Actions */}
              <div className="space-y-6">
                {/* Product Settings */}
                <Card>
                  <CardHeader>
                    <CardTitle>Product Settings</CardTitle>
                    <CardDescription>
                      Configure product visibility and features
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="active">Active</Label>
                        <p className="text-sm text-gray-500">Show product on store</p>
                      </div>
                      <Switch
                        id="active"
                        checked={formData.active}
                        onCheckedChange={(checked) => handleInputChange("active", checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="featured">Featured</Label>
                        <p className="text-sm text-gray-500">Highlight product</p>
                      </div>
                      <Switch
                        id="featured"
                        checked={formData.featured}
                        onCheckedChange={(checked) => handleInputChange("featured", checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="is_heavy">Heavy Item</Label>
                        <p className="text-sm text-gray-500">Requires special handling</p>
                      </div>
                      <Switch
                        id="is_heavy"
                        checked={formData.is_heavy}
                        onCheckedChange={(checked) => handleInputChange("is_heavy", checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="supports_grinding">Supports Grinding</Label>
                        <p className="text-sm text-gray-500">Can be ground/processed</p>
                      </div>
                      <Switch
                        id="supports_grinding"
                        checked={formData.supports_grinding}
                        onCheckedChange={(checked) => handleInputChange("supports_grinding", checked)}
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Actions */}
                <Card>
                  <CardHeader>
                    <CardTitle>Actions</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Button
                      type="submit"
                      className="w-full bg-primary hover:bg-primary/90"
                      disabled={updating}
                    >
                      {updating ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                          Updating...
                        </>
                      ) : (
                        "Update Product"
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      onClick={() => setShowUpdateForm(false)}
                    >
                      Cancel
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </form>
        ) : (
          // Product Details View
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column - Product Info */}
            <div className="lg:col-span-2 space-y-6">
              {/* Basic Information Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Package className="h-5 w-5" />
                    Product Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-medium text-gray-500">Product Name</Label>
                      <p className="mt-1 text-lg font-semibold">{product.name}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-gray-500">Slug</Label>
                      <p className="mt-1 font-mono text-sm bg-gray-50 p-2 rounded">{product.slug}</p>
                    </div>
                  </div>

                  <div>
                    <Label className="text-sm font-medium text-gray-500">Category</Label>
                    <p className="mt-1">
                      {product.categories?.name ? (
                        <Badge variant="secondary">{product.categories.name}</Badge>
                      ) : (
                        <span className="text-gray-400">No category</span>
                      )}
                    </p>
                  </div>

                  <div>
                    <Label className="text-sm font-medium text-gray-500">Short Description</Label>
                    <p className="mt-1 text-gray-700">{product.short_description}</p>
                  </div>

                  {product.long_description && (
                    <div>
                      <Label className="text-sm font-medium text-gray-500">Long Description</Label>
                      <p className="mt-1 text-gray-700 whitespace-pre-line">{product.long_description}</p>
                    </div>
                  )}

                  {product.origin_source && (
                    <div>
                      <Label className="text-sm font-medium text-gray-500">Origin/Source</Label>
                      <p className="mt-1 text-gray-700">{product.origin_source}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Pricing & Inventory Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ShoppingCart className="h-5 w-5" />
                    Pricing & Inventory
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div>
                        <Label className="text-sm font-medium text-gray-500">Starting Price</Label>
                        <p className="mt-1 text-2xl font-bold text-primary">
                          ₦{getMinPrice(product).toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-gray-500">Delivery Fee</Label>
                        <p className="mt-1 text-lg font-semibold">
                          ₦{product.delivery_fee?.toLocaleString() || "0"}
                        </p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-gray-500">Stock Quantity</Label>
                        <p className="mt-1 text-lg font-semibold">{product.stock_quantity}</p>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <Label className="text-sm font-medium text-gray-500">Availability</Label>
                        <div className="mt-1">{getAvailabilityBadge(product.availability_status)}</div>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-gray-500">Unit</Label>
                        <p className="mt-1 text-lg font-semibold">{product.unit}</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Purchase Options Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ShoppingCart className="h-5 w-5" />
                    Purchase Options
                  </CardTitle>
                  <CardDescription>
                    Available purchase options for this product
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {product.product_purchase_options && product.product_purchase_options.length > 0 ? (
                    <div className="space-y-3">
                      {product.product_purchase_options
                        .sort((a, b) => a.display_order - b.display_order)
                        .map((option, index) => (
                          <div
                            key={option.id}
                            className={`p-4 border rounded-lg ${
                              option.is_available ? 'border-gray-200 bg-white' : 'border-gray-100 bg-gray-50'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className={`w-3 h-3 rounded-full ${
                                  option.is_available ? 'bg-green-500' : 'bg-gray-300'
                                }`} />
                                <span className="font-medium">
                                  {option.measurement_units?.display_name || 'Unknown Unit'}
                                </span>
                              </div>
                              <div className="flex items-center gap-4">
                                <div className="text-right">
                                  <p className="text-lg font-bold text-primary">
                                    ₦{option.price.toLocaleString()}
                                  </p>
                                  {option.grinding_fee > 0 && (
                                    <p className="text-sm text-gray-500">
                                      +₦{option.grinding_fee.toLocaleString()} grinding
                                    </p>
                                  )}
                                </div>
                                <Badge variant={option.is_available ? "default" : "secondary"}>
                                  {option.is_available ? "Available" : "Unavailable"}
                                </Badge>
                              </div>
                            </div>
                            {option.display_order > 0 && (
                              <p className="text-xs text-gray-500 mt-2">
                                Display order: {option.display_order}
                              </p>
                            )}
                          </div>
                        ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <ShoppingCart className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                      <p>No purchase options available</p>
                      <p className="text-sm">Add purchase options to allow customers to buy this product</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Images Card */}
              <Card>
                <CardHeader>
                  <CardTitle>Product Images</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <Label className="text-sm font-medium text-gray-500">Main Image</Label>
                      {product.main_image_url ? (
                        <div className="mt-2">
                          <img
                            src={product.main_image_url}
                            alt={product.name}
                            className="h-48 w-48 object-cover rounded-lg border"
                          />
                          <p className="mt-1 text-sm text-gray-500 break-all">{product.main_image_url}</p>
                        </div>
                      ) : (
                        <p className="mt-2 text-gray-400">No main image</p>
                      )}
                    </div>

                    {product.gallery_images && product.gallery_images.length > 0 && (
                      <div>
                        <Label className="text-sm font-medium text-gray-500">Gallery Images</Label>
                        <div className="mt-2 grid grid-cols-2 md:grid-cols-3 gap-4">
                          {product.gallery_images.map((image, index) => (
                            <div key={index} className="space-y-2">
                              <img
                                src={image}
                                alt={`${product.name} gallery ${index + 1}`}
                                className="h-32 w-full object-cover rounded-lg border"
                              />
                              <p className="text-xs text-gray-500 truncate">{image}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right Column - Status & Metadata */}
            <div className="space-y-6">
              {/* Product Status Card */}
              <Card>
                <CardHeader>
                  <CardTitle>Product Status</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Active</span>
                    {getStatusIcon(product.active)}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Featured</span>
                    {getStatusIcon(product.featured)}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium flex items-center gap-2">
                      <Weight className="h-4 w-4" />
                      Heavy Item
                    </span>
                    {getStatusIcon(product.is_heavy)}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium flex items-center gap-2">
                      <Zap className="h-4 w-4" />
                      Supports Grinding
                    </span>
                    {getStatusIcon(product.supports_grinding)}
                  </div>
                </CardContent>
              </Card>

              {/* Timestamps Card */}
              <Card>
                <CardHeader>
                  <CardTitle>Timestamps</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Created</Label>
                    <p className="mt-1 text-sm">{formatDate(product.created_at)}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Last Updated</Label>
                    <p className="mt-1 text-sm">{formatDate(product.updated_at)}</p>
                  </div>
                </CardContent>
              </Card>

              {/* Quick Actions Card */}
              <Card>
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button
                    onClick={() => setShowPurchaseOptionsForm(true)}
                    variant="outline"
                    className="w-full justify-start"
                  >
                    <ShoppingCart className="h-4 w-4 mr-2" />
                    Edit Purchase Options
                  </Button>
                  <Button
                    onClick={() => setShowUpdateForm(true)}
                    className="w-full justify-start bg-primary hover:bg-primary/90"
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    Edit Product
                  </Button>
                  <Button
                    onClick={handleDelete}
                    variant="destructive"
                    className="w-full justify-start"
                    disabled={deleting}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    {deleting ? "Deleting..." : "Delete Product"}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>

      <ToastContainer toasts={toasts} onClose={removeToast} />
    </div>
  );
}