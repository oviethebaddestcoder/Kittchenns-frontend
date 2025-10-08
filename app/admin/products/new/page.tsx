"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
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
import { ArrowLeft, Plus, Trash2, Upload, X, Package  } from "lucide-react";
import Link from "next/link";
import { useAdminData } from "@/hooks/use-admin";
import { getMeasurementUnitsByProductCategory } from "@/lib/measurement-units";
import { CATEGORIES, getCategoryById } from "@/lib/categories";

interface PurchaseOption {
  measurement_unit_id: string;
  price: number;
  grinding_fee: number;
  is_available: boolean;
  display_order: number;
}

export default function AddProductPage() {
  const router = useRouter();
  const { toasts, addToast, removeToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const { token } = useAdminData();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    category_id: "",
    category_type: "",
    short_description: "",
    long_description: "",
    origin_source: "",
    delivery_fee: "0",
    unit: "piece",
    availability_status: "available",
    stock_quantity: "0",
    active: true,
    featured: false,
    is_heavy: false,
    supports_grinding: false,
  });

  const [mainImage, setMainImage] = useState<File | null>(null);
  const [mainImagePreview, setMainImagePreview] = useState<string>("");
  const [galleryImages, setGalleryImages] = useState<File[]>([]);
  const [galleryPreviews, setGalleryPreviews] = useState<string[]>([]);
  const [purchaseOptions, setPurchaseOptions] = useState<PurchaseOption[]>([]);

  // Get measurement units based on selected category
  const selectedCategory = getCategoryById(formData.category_id);
  const categoryType = selectedCategory?.category_type || '';
  const measurementUnits = categoryType ? getMeasurementUnitsByProductCategory(categoryType) : [];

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

    // When category changes, also update category_type
    if (field === "category_id") {
      const selectedCat = getCategoryById(value as string);
      if (selectedCat) {
        setFormData((prev) => ({
          ...prev,
          category_type: selectedCat.category_type,
        }));
        
        console.log("Category selected:", {
          category_id: selectedCat.id,
          category_type: selectedCat.category_type,
          name: selectedCat.name
        });
      }
      
      // Reset purchase options when category changes
      if (purchaseOptions.length > 0) {
        setPurchaseOptions([]);
      }
    }
  };

  // Handle main image upload
  const handleMainImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        addToast({
          type: "error",
          title: "Error",
          description: "Please select a valid image file",
        });
        return;
      }

      // Validate file size (5MB max)
      if (file.size > 5 * 1024 * 1024) {
        addToast({
          type: "error",
          title: "Error",
          description: "Image size must be less than 5MB",
        });
        return;
      }

      setMainImage(file);
      const previewUrl = URL.createObjectURL(file);
      setMainImagePreview(previewUrl);
    }
  };

  // Handle gallery images upload
  const handleGalleryUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    
    if (files.length > 0) {
      // Validate files
      const validFiles = files.filter(file => {
        if (!file.type.startsWith('image/')) {
          addToast({
            type: "error",
            title: "Error",
            description: `Skipped ${file.name} - not a valid image file`,
          });
          return false;
        }
        if (file.size > 5 * 1024 * 1024) {
          addToast({
            type: "error",
            title: "Error",
            description: `Skipped ${file.name} - file too large (max 5MB)`,
          });
          return false;
        }
        return true;
      });

      if (validFiles.length > 0) {
        setGalleryImages(prev => [...prev, ...validFiles]);
        
        // Create previews
        const newPreviews = validFiles.map(file => URL.createObjectURL(file));
        setGalleryPreviews(prev => [...prev, ...newPreviews]);
      }
    }
  };

  // Remove gallery image
  const removeGalleryImage = (index: number) => {
    setGalleryImages(prev => prev.filter((_, i) => i !== index));
    setGalleryPreviews(prev => {
      URL.revokeObjectURL(prev[index]); // Clean up memory
      return prev.filter((_, i) => i !== index);
    });
  };

  // Remove main image
  const removeMainImage = () => {
    if (mainImagePreview) {
      URL.revokeObjectURL(mainImagePreview);
    }
    setMainImage(null);
    setMainImagePreview("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Add purchase option
  const addPurchaseOption = () => {
    if (measurementUnits.length === 0) {
      addToast({
        type: "error",
        title: "Error",
        description: "Please select a category first to see available measurement units",
      });
      return;
    }

    const nextDisplayOrder = purchaseOptions.length > 0 
      ? Math.max(...purchaseOptions.map(opt => opt.display_order)) + 1 
      : 1;

    setPurchaseOptions(prev => [
      ...prev,
      {
        measurement_unit_id: measurementUnits[0]?.id || "",
        price: 0,
        grinding_fee: 0,
        is_available: true,
        display_order: nextDisplayOrder,
      },
    ]);
  };

  // Update purchase option
  const updatePurchaseOption = (index: number, field: keyof PurchaseOption, value: any) => {
    setPurchaseOptions(prev =>
      prev.map((option, i) =>
        i === index ? { ...option, [field]: value } : option
      )
    );
  };

  // Remove purchase option
  const removePurchaseOption = (index: number) => {
    setPurchaseOptions(prev => prev.filter((_, i) => i !== index));
  };

  // Handle form submission with FormData
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate required fields
    if (!mainImage) {
      addToast({
        type: "error",
        title: "Error",
        description: "Main image is required",
      });
      return;
    }

    if (!formData.name || !formData.slug || !formData.category_id || !formData.category_type || !formData.short_description) {
      addToast({
        type: "error",
        title: "Error",
        description: "Please fill in all required fields",
      });
      return;
    }

    if (purchaseOptions.length === 0) {
      addToast({
        type: "error",
        title: "Error",
        description: "At least one purchase option is required",
      });
      return;
    }

    setLoading(true);
    setUploading(true);

    try {
      // Create FormData object
      const formDataToSend = new FormData();

      // Append main image
      if (mainImage) {
        formDataToSend.append("main_image", mainImage);
      }

      // Append gallery images
      galleryImages.forEach((image, index) => {
        formDataToSend.append("gallery_images", image);
      });

      // Append form data - BOTH category_id AND category_type
      formDataToSend.append("name", formData.name);
      formDataToSend.append("slug", formData.slug);
      formDataToSend.append("category_id", formData.category_id); // Real category ID
      formDataToSend.append("category_type", formData.category_type); // Category type for measurement units
      formDataToSend.append("short_description", formData.short_description);
      formDataToSend.append("long_description", formData.long_description);
      formDataToSend.append("origin_source", formData.origin_source);
      formDataToSend.append("delivery_fee", formData.delivery_fee);
      formDataToSend.append("unit", formData.unit);
      formDataToSend.append("availability_status", formData.availability_status);
      formDataToSend.append("stock_quantity", formData.stock_quantity);
      formDataToSend.append("active", formData.active.toString());
      formDataToSend.append("featured", formData.featured.toString());
      formDataToSend.append("is_heavy", formData.is_heavy.toString());
      formDataToSend.append("supports_grinding", formData.supports_grinding.toString());

      // Append purchase options as JSON string
      formDataToSend.append("purchase_options", JSON.stringify(
        purchaseOptions.map(option => ({
          ...option,
          price: Number(option.price),
          grinding_fee: Number(option.grinding_fee),
        }))
      ));

      console.log("✅ Sending form data:", {
        name: formData.name,
        slug: formData.slug,
        category_id: formData.category_id, // Real ID from database
        category_type: formData.category_type, // Type for measurement units
        short_description: formData.short_description,
        purchase_options: purchaseOptions,
        measurement_units_available: measurementUnits.length
      });

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/products`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formDataToSend,
        }
      );

      const data = await response.json();

      if (response.ok && data.success) {
        addToast({
          type: "success",
          title: "Success!",
          description: "Product created successfully",
        });
        router.push("/admin/products");
      } else {
        throw new Error(data.error || data.message || "Failed to create product");
      }
    } catch (error) {
      console.error("Error creating product:", error);
      addToast({
        type: "error",
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to create product",
      });
    } finally {
      setLoading(false);
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center space-x-4">
            <Link href="/admin/products">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Products
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Add New Product
              </h1>
              <p className="text-gray-600 mt-1">
                Create a new product for your inventory
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column - Basic Information */}
            <div className="lg:col-span-2 space-y-6">
              {/* Basic Information Card */}
              <Card>
                <CardHeader>
                  <CardTitle>Basic Information</CardTitle>
                  <CardDescription>
                    Enter the basic details of your product
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Product Name *</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) =>
                          handleInputChange("name", e.target.value)
                        }
                        placeholder="e.g., Premium Millets"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="slug">Slug *</Label>
                      <Input
                        id="slug"
                        value={formData.slug}
                        onChange={(e) =>
                          handleInputChange("slug", e.target.value)
                        }
                        placeholder="e.g., premium-millets"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="category">Category *</Label>
                    <Select
                      value={formData.category_id}
                      onValueChange={(value) =>
                        handleInputChange("category_id", value)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a category" />
                      </SelectTrigger>
                      <SelectContent>
                        {CATEGORIES.map((category) => (
                          <SelectItem key={category.id} value={category.id}>
                            {category.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {formData.category_type && (
                      <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                        <p className="text-sm text-blue-700">
                          <span className="font-semibold">Category:</span> {selectedCategory?.name}
                        </p>
                        <p className="text-sm text-blue-700">
                          <span className="font-semibold">Category Type:</span> {formData.category_type}
                        </p>
                        <p className="text-xs text-blue-600 mt-1">
                          Available measurement units: {measurementUnits.length}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="short_description">
                      Short Description *
                    </Label>
                    <Input
                      id="short_description"
                      value={formData.short_description}
                      onChange={(e) =>
                        handleInputChange("short_description", e.target.value)
                      }
                      placeholder="Brief description of the product"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="long_description">Long Description</Label>
                    <Textarea
                      id="long_description"
                      value={formData.long_description}
                      onChange={(e) =>
                        handleInputChange("long_description", e.target.value)
                      }
                      placeholder="Detailed description of the product"
                      rows={4}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="origin_source">Origin/Source</Label>
                      <Input
                        id="origin_source"
                        value={formData.origin_source}
                        onChange={(e) =>
                          handleInputChange("origin_source", e.target.value)
                        }
                        placeholder="e.g., Local Farm"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="delivery_fee">Delivery Fee (₦)</Label>
                      <Input
                        id="delivery_fee"
                        type="number"
                        value={formData.delivery_fee}
                        onChange={(e) =>
                          handleInputChange("delivery_fee", e.target.value)
                        }
                        placeholder="150"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Purchase Options Card */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Purchase Options</CardTitle>
                      <CardDescription>
                        Configure different measurement units and pricing
                        {formData.category_type && ` for ${selectedCategory?.name}`}
                      </CardDescription>
                    </div>
                    <Button 
                      type="button" 
                      onClick={addPurchaseOption} 
                      size="sm"
                      disabled={!formData.category_id || measurementUnits.length === 0}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Option
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {!formData.category_id ? (
                    <div className="text-center py-8 text-gray-500">
                      <Package className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                      <p>Select a category to see available measurement units</p>
                    </div>
                  ) : measurementUnits.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <Package className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                      <p>No measurement units available for {formData.category_type} category</p>
                      <p className="text-sm">Please select a different category</p>
                    </div>
                  ) : purchaseOptions.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <Package className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                      <p>No purchase options added yet</p>
                      <p className="text-sm">Click "Add Option" to create your first purchase option</p>
                    </div>
                  ) : (
                    purchaseOptions.map((option, index) => (
                      <div
                        key={index}
                        className="border rounded-lg p-4 space-y-4"
                      >
                        <div className="flex items-center justify-between">
                          <h4 className="font-medium">
                            Purchase Option {index + 1}
                          </h4>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removePurchaseOption(index)}
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>Measurement Unit *</Label>
                            <Select
                              value={option.measurement_unit_id}
                              onValueChange={(value) =>
                                updatePurchaseOption(index, "measurement_unit_id", value)
                              }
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
                            <Label>Display Order</Label>
                            <Input
                              type="number"
                              value={option.display_order}
                              onChange={(e) =>
                                updatePurchaseOption(index, "display_order", parseInt(e.target.value))
                              }
                              min="1"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>Price (₦) *</Label>
                            <Input
                              type="number"
                              value={option.price}
                              onChange={(e) =>
                                updatePurchaseOption(index, "price", parseFloat(e.target.value))
                              }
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
                              onChange={(e) =>
                                updatePurchaseOption(index, "grinding_fee", parseFloat(e.target.value))
                              }
                              placeholder="0.00"
                              step="0.01"
                            />
                          </div>
                        </div>

                        <div className="flex items-center space-x-2">
                          <Switch
                            checked={option.is_available}
                            onCheckedChange={(checked) =>
                              updatePurchaseOption(index, "is_available", checked)
                            }
                          />
                          <Label>Available for purchase</Label>
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              {/* Inventory Card */}
              <Card>
                <CardHeader>
                  <CardTitle>Inventory</CardTitle>
                  <CardDescription>
                    Set inventory details
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="stock_quantity">Stock Quantity</Label>
                      <Input
                        id="stock_quantity"
                        type="number"
                        value={formData.stock_quantity}
                        onChange={(e) =>
                          handleInputChange("stock_quantity", e.target.value)
                        }
                        placeholder="100"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="availability_status">
                        Availability Status
                      </Label>
                      <Select
                        value={formData.availability_status}
                        onValueChange={(value) =>
                          handleInputChange("availability_status", value)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="available">Available</SelectItem>
                          <SelectItem value="out_of_stock">
                            Out of Stock
                          </SelectItem>
                          <SelectItem value="seasonal">
                            Seasonal
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right Column - Media & Settings */}
            <div className="space-y-6">
              {/* Main Image Card */}
              <Card>
                <CardHeader>
                  <CardTitle>Main Image *</CardTitle>
                  <CardDescription>
                    Primary product image (max 5MB)
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {mainImagePreview ? (
                    <div className="relative">
                      <img
                        src={mainImagePreview}
                        alt="Main product preview"
                        className="w-full h-48 object-cover rounded-lg"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        className="absolute top-2 right-2"
                        onClick={removeMainImage}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <div
                      className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-gray-400 transition-colors"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload className="h-8 w-8 mx-auto text-gray-400 mb-4" />
                      <p className="text-sm text-gray-600">
                        Click to upload main image
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        PNG, JPG, JPEG up to 5MB
                      </p>
                    </div>
                  )}
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleMainImageUpload}
                    accept="image/*"
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    Choose Main Image
                  </Button>
                </CardContent>
              </Card>

              {/* Gallery Images Card */}
              <Card>
                <CardHeader>
                  <CardTitle>Gallery Images</CardTitle>
                  <CardDescription>
                    Additional product images (max 5MB each)
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    {galleryPreviews.map((preview, index) => (
                      <div key={index} className="relative">
                        <img
                          src={preview}
                          alt={`Gallery ${index + 1}`}
                          className="w-full h-24 object-cover rounded-lg"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          className="absolute -top-2 -right-2 h-6 w-6 p-0"
                          onClick={() => removeGalleryImage(index)}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>

                  <input
                    type="file"
                    ref={galleryInputRef}
                    onChange={handleGalleryUpload}
                    accept="image/*"
                    multiple
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => galleryInputRef.current?.click()}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Gallery Images
                  </Button>
                </CardContent>
              </Card>

              {/* Settings Card */}
              <Card>
                <CardHeader>
                  <CardTitle>Product Settings</CardTitle>
                  <CardDescription>
                    Configure product options and visibility
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Active</Label>
                      <p className="text-sm text-gray-500">
                        Show product in store
                      </p>
                    </div>
                    <Switch
                      checked={formData.active}
                      onCheckedChange={(checked) =>
                        handleInputChange("active", checked)
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Featured</Label>
                      <p className="text-sm text-gray-500">
                        Highlight this product
                      </p>
                    </div>
                    <Switch
                      checked={formData.featured}
                      onCheckedChange={(checked) =>
                        handleInputChange("featured", checked)
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Heavy Item</Label>
                      <p className="text-sm text-gray-500">
                        Item requires special handling
                      </p>
                    </div>
                    <Switch
                      checked={formData.is_heavy}
                      onCheckedChange={(checked) =>
                        handleInputChange("is_heavy", checked)
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Supports Grinding</Label>
                      <p className="text-sm text-gray-500">
                        Can be ground for customer
                      </p>
                    </div>
                    <Switch
                      checked={formData.supports_grinding}
                      onCheckedChange={(checked) =>
                        handleInputChange("supports_grinding", checked)
                      }
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Submit Card */}
              <Card>
                <CardContent className="p-6">
                  <Button
                    type="submit"
                    className="w-full bg-primary hover:bg-primary/90"
                    disabled={loading || uploading || !mainImage}
                  >
                    {loading || uploading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                        {uploading ? "Uploading..." : "Creating Product..."}
                      </>
                    ) : (
                      "Create Product"
                    )}
                  </Button>
                  {!mainImage && (
                    <p className="text-sm text-red-500 mt-2 text-center">
                      Main image is required
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </form>
      </div>

      <ToastContainer toasts={toasts} onClose={removeToast} />
    </div>
  );
}