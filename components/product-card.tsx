"use client";

import { useState } from "react";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Minus, Plus, ShoppingCart, Package, Info, ImageOff } from "lucide-react";
import { useRouter } from "next/navigation";

interface MeasurementUnit {
  id: string;
  name: string;
  display_name: string;
  category_type: string;
}

interface PurchaseOption {
  id: string;
  price: number;
  grinding_fee: number;
  is_available: boolean;
  measurement_units: MeasurementUnit;
}

interface Product {
  id: string;
  name: string;
  slug: string;
  short_description: string;
  main_image_url: string | null;
  stock_quantity: number;
  availability_status?: string; // Made optional
  is_heavy: boolean;
  supports_grinding: boolean;
  category_type: string;
  available_purchase_options: PurchaseOption[];
  categories?: { name: string; slug: string } | null;
}

interface ProductCardProps {
  product: Product;
  onAddToCart: (
    productId: string,
    quantity: number,
    purchaseOptionId?: string,
    event?: React.MouseEvent
  ) => void;
  isOrderWindowOpen: boolean;
  isAddingToCart?: boolean;
}

export function ProductCard({
  product,
  onAddToCart,
  isOrderWindowOpen,
  isAddingToCart = false,
}: ProductCardProps) {
  const [showModal, setShowModal] = useState(false);
  const [selectedOptionId, setSelectedOptionId] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const [needsGrinding, setNeedsGrinding] = useState(false);
  const [imageError, setImageError] = useState(false);
  const router = useRouter();

  // Safe availability status with fallback
  const availabilityStatus = product.availability_status || "available";

  // Calculate price range
  const prices = product.available_purchase_options.map((opt) => opt.price);
  const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
  const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;
  const priceDisplay =
    minPrice === maxPrice
      ? `₦${minPrice.toLocaleString()}`
      : `₦${minPrice.toLocaleString()} - ₦${maxPrice.toLocaleString()}`;

  // Get selected option details
  const selectedOption = product.available_purchase_options.find(
    (opt) => opt.id === selectedOptionId
  );

  // Calculate total
  const calculateTotal = () => {
    if (!selectedOption) return 0;
    const basePrice = selectedOption.price * quantity;
    const grindingCost = needsGrinding ? selectedOption.grinding_fee * quantity : 0;
    return basePrice + grindingCost;
  };

  const handleQuantityChange = (change: number) => {
    setQuantity(Math.max(1, quantity + change));
  };

  const handleAddToCartClick = () => {
    // If only one option, add directly
    if (product.available_purchase_options.length === 1) {
      const singleOption = product.available_purchase_options[0];
      onAddToCart(product.id, 1, singleOption.id);
      return;
    }
    // Otherwise open modal
    setShowModal(true);
    setSelectedOptionId(product.available_purchase_options[0]?.id || "");
  };

  const handleConfirmAddToCart = (e: React.MouseEvent) => {
    if (!selectedOptionId) return;
    onAddToCart(product.id, quantity, selectedOptionId, e);
    setShowModal(false);
    // Reset state
    setQuantity(1);
    setNeedsGrinding(false);
  };

  const getStockStatus = () => {
    if (product.stock_quantity === 0)
      return { text: "Out of Stock", variant: "destructive" as const };
    if (product.stock_quantity < 20)
      return { text: "Low Stock", variant: "secondary" as const };
    return { text: "In Stock", variant: "default" as const };
  };

  // FIXED: Safe availability status check
  const getAvailabilityColor = () => {
    switch (availabilityStatus.toLowerCase()) {
      case "available":
        return "bg-green-100 text-green-800";
      case "seasonal":
        return "bg-yellow-100 text-yellow-800";
      case "out of stock":
      case "out_of_stock":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getAvailabilityText = () => {
    switch (availabilityStatus.toLowerCase()) {
      case "available":
        return "In Stock";
      case "seasonal":
        return "Seasonal";
      case "out of stock":
      case "out_of_stock":
        return "Out of Stock";
      default:
        return "Available";
    }
  };

  const stockStatus = getStockStatus();
  const isDisabled =
    !isOrderWindowOpen ||
    product.stock_quantity === 0 ||
    availabilityStatus.toLowerCase() === "out of stock" ||
    availabilityStatus.toLowerCase() === "out_of_stock" ||
    product.available_purchase_options.length === 0;

  const hasValidImage = product.main_image_url && !imageError;

  return (
    <>
      <Card className="group hover:shadow-lg transition-shadow duration-200 h-full flex flex-col">
        <CardContent className="p-3 sm:p-4 flex flex-col h-full">
          {/* Product Image */}
          <div
            className="relative aspect-square mb-2 sm:mb-3 overflow-hidden rounded-lg bg-gray-100 cursor-pointer flex-shrink-0"
          >
            {hasValidImage ? (
              <Image
                src={product.main_image_url}
                alt={product.name}
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-200"
                onError={() => setImageError(true)}
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200">
                <ImageOff className="h-12 w-12 sm:h-16 sm:w-16 text-gray-400" />
              </div>
            )}
            
            {/* Availability Badge */}
            <Badge
              className={`absolute top-1 sm:top-2 right-1 sm:right-2 text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5 ${getAvailabilityColor()}`}
            >
              {getAvailabilityText()} {/* Use the safe text function */}
            </Badge>
            
            {/* Heavy Item Badge */}
            {product.is_heavy && (
              <Badge className="absolute top-1 sm:top-2 left-1 sm:left-2 text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5 bg-blue-100 text-blue-800">
                Heavy
              </Badge>
            )}
          </div>

          {/* Product Info */}
          <div className="space-y-1.5 sm:space-y-2 flex-1 flex flex-col">
            <div>
              <h3
                className="font-semibold text-xs sm:text-sm line-clamp-2 text-foreground cursor-pointer hover:text-primary transition-colors min-h-[2.5rem] sm:min-h-[2.75rem]"
              >
                {product.name}
              </h3>
              {product.categories && (
                <Badge variant="outline" className="text-[10px] sm:text-xs mt-1">
                  {product.categories.name}
                </Badge>
              )}
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-base sm:text-lg font-bold text-primary truncate">
                  {priceDisplay}
                </p>
                <p className="text-[10px] sm:text-xs text-muted-foreground truncate">
                  {product.available_purchase_options.length > 1
                    ? `${product.available_purchase_options.length} options`
                    : product.available_purchase_options[0]?.measurement_units?.display_name || "Unit"}
                </p>
              </div>
              <Badge variant={stockStatus.variant} className="text-[10px] sm:text-xs whitespace-nowrap">
                {stockStatus.text}
              </Badge>
            </div>

            {/* Features */}
            {product.supports_grinding && (
              <div className="flex gap-1 flex-wrap">
                <Badge variant="outline" className="text-[10px] sm:text-xs">
                  Grinding Available
                </Badge>
              </div>
            )}

            {/* Add to Cart Button */}
            <div className="mt-auto pt-1.5 sm:pt-2">
              <Button
                onClick={handleAddToCartClick}
                disabled={isDisabled || isAddingToCart}
                className="w-full text-xs sm:text-sm h-8 sm:h-9"
                size="sm"
              >
                <ShoppingCart className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                {isAddingToCart
                  ? "Adding..."
                  : isDisabled
                  ? "Unavailable"
                  : product.available_purchase_options.length === 1
                  ? "Add to Cart"
                  : "Select Options"}
              </Button>

              {!isOrderWindowOpen && (
                <p className="text-[10px] sm:text-xs text-muted-foreground text-center mt-1">
                  Order window closed
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Purchase Options Modal */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">{product.name}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Product Image */}
            <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-gray-100">
              {hasValidImage ? (
                <Image
                  src={product.main_image_url}
                  alt={product.name}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 448px"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200">
                  <ImageOff className="h-20 w-20 text-gray-400" />
                </div>
              )}
            </div>

            {/* Description */}
            {product.short_description && (
              <p className="text-sm text-muted-foreground">
                {product.short_description}
              </p>
            )}

            {/* Purchase Options */}
            <div className="space-y-3">
              <Label className="text-base font-semibold flex items-center gap-2">
                <Package className="h-4 w-4" />
                Select Size/Unit
              </Label>
              <RadioGroup value={selectedOptionId} onValueChange={setSelectedOptionId}>
                {product.available_purchase_options.map((option) => (
                  <div
                    key={option.id}
                    className={`flex items-center space-x-3 rounded-lg border p-4 cursor-pointer transition-all ${
                      selectedOptionId === option.id
                        ? "border-primary bg-primary/5"
                        : "border-gray-200 hover:border-primary/50"
                    }`}
                    onClick={() => setSelectedOptionId(option.id)}
                  >
                    <RadioGroupItem value={option.id} id={option.id} />
                    <Label
                      htmlFor={option.id}
                      className="flex-1 cursor-pointer flex justify-between items-center"
                    >
                      <span className="font-medium">
                        {option.measurement_units?.display_name || "Unit"}
                      </span>
                      <span className="text-primary font-bold">
                        ₦{option.price.toLocaleString()}
                      </span>
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            {/* Grinding Option */}
            {product.supports_grinding && selectedOption && selectedOption.grinding_fee > 0 && (
              <div className="flex items-start space-x-3 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                <input
                  type="checkbox"
                  id="grinding"
                  checked={needsGrinding}
                  onChange={(e) => setNeedsGrinding(e.target.checked)}
                  className="mt-1"
                />
                <div className="flex-1">
                  <Label htmlFor="grinding" className="cursor-pointer font-medium">
                    Add Grinding Service
                  </Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    +₦{selectedOption.grinding_fee.toLocaleString()} per unit
                  </p>
                </div>
              </div>
            )}

            {/* Quantity Selector */}
            <div className="space-y-2">
              <Label className="text-base font-semibold">Quantity</Label>
              <div className="flex items-center justify-center space-x-4">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => handleQuantityChange(-1)}
                  disabled={quantity <= 1}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="text-2xl font-bold w-16 text-center">{quantity}</span>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => handleQuantityChange(1)}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Price Breakdown */}
            {selectedOption && (
              <div className="space-y-2 p-4 bg-gray-50 rounded-lg">
                <div className="flex justify-between text-sm">
                  <span>
                    {selectedOption.measurement_units?.display_name || "Unit"} x {quantity}
                  </span>
                  <span>₦{(selectedOption.price * quantity).toLocaleString()}</span>
                </div>
                {needsGrinding && (
                  <div className="flex justify-between text-sm text-amber-700">
                    <span>Grinding Fee</span>
                    <span>
                      +₦{(selectedOption.grinding_fee * quantity).toLocaleString()}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold pt-2 border-t">
                  <span>Total</span>
                  <span className="text-primary">₦{calculateTotal().toLocaleString()}</span>
                </div>
              </div>
            )}

            {/* Heavy Item Info */}
            {product.is_heavy && (
              <div className="flex items-start gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm">
                <Info className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                <p className="text-blue-900">
                  This is a heavy item. Additional delivery fees may apply based on your
                  location.
                </p>
              </div>
            )}

            {/* Add to Cart Button */}
            <Button
              onClick={handleConfirmAddToCart}
              disabled={!selectedOptionId || isAddingToCart}
              className="w-full"
              size="lg"
            >
              <ShoppingCart className="h-5 w-5 mr-2" />
              {isAddingToCart ? "Adding..." : `Add ${quantity} to Cart`}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}