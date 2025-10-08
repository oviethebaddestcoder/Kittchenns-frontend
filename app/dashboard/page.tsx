"use client"

import { useState, useEffect, useCallback, useRef, useMemo } from "react"
import { useRouter } from "next/navigation"
import { DashboardNavbar } from "@/components/dashboard-navbar"
import { ProductCard } from "@/components/product-card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useToast } from "@/hooks/use-toast"
import { Clock, MapPin, Users, TrendingDown, Truck, ShoppingCart, ChevronLeft, ChevronRight, CheckCircle2, Loader2 } from "lucide-react"
import { useUserData } from "@/hooks/use-user"
import { productsApi } from "@/lib/products"
import { ordersApi } from "@/lib/orders"
import Link from "next/link"

import { LocationModal } from "@/components/area-picker-modal"
import { useLocation } from "@/context/use-location"


interface PurchaseOption {
  id: string
  price: number
  grinding_fee: number
  is_available: boolean
  display_order: number
  measurement_units: {
    id: string
    name: string
    display_name: string
    category_type: string
  }
}

interface Product {
  id: string
  name: string
  slug: string
  short_description: string
  main_image_url: string
  base_price: number
  is_heavy: boolean
  supports_grinding: boolean
  availability_status: string
  featured: boolean
  category_type: string
  product_purchase_options: PurchaseOption[]
  available_purchase_options: PurchaseOption[]
  categories: {
    name: string
    slug: string
  }
  min_price: number
  max_price: number
  price_range: string
}

interface Category {
  id?: string
  name: string
  slug: string
  productCount: number
}

interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

const CartFloatingIcon = ({ position }: { position: { x: number; y: number } }) => {
  return (
    <div
      className="fixed pointer-events-none z-[9999]"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        animation: "floatToCart 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards",
      }}
    >
      <div className="relative">
        <CheckCircle2 className="h-8 w-8 text-green-500 animate-bounce-subtle" />
        <div className="absolute inset-0 bg-green-500 rounded-full opacity-20 animate-ping" />
      </div>
      <style jsx>{`
        @keyframes floatToCart {
          0% {
            transform: scale(1) translateY(0);
            opacity: 1;
          }
          50% {
            transform: scale(1.2) translateY(-20px);
            opacity: 0.8;
          }
          100% {
            transform: scale(0.3) translate(calc(100vw - 100px), -80vh);
            opacity: 0;
          }
        }
        @keyframes bounce-subtle {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-4px);
          }
        }
        .animate-bounce-subtle {
          animation: bounce-subtle 0.5s ease-in-out;
        }
      `}</style>
    </div>
  )
}

function DashboardContent() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [categoriesLoading, setCategoriesLoading] = useState(true)
  const [categories, setCategories] = useState<Category[]>([])
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [isSearching, setIsSearching] = useState(false)
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPreviousPage: false,
  })
  const [currentPage, setCurrentPage] = useState(1)
  const [cartItemCount, setCartItemCount] = useState(0)
  const [addingToCart, setAddingToCart] = useState<string | null>(null)
  const [cartAnimations, setCartAnimations] = useState<Array<{ id: string; x: number; y: number }>>([])
  const [cartBounce, setCartBounce] = useState(false)
  
  const { isLoggedIn, user } = useUserData()
  const { toast } = useToast()
  const router = useRouter()

  // Use the location context
  const { 
    userLocation, 
    isLoading: locationLoading, 
    showLocationModal, 
    setShowLocationModal,
    setUserLocation 
  } = useLocation()

  const cartFetchInProgress = useRef(false)
  const isMountedRef = useRef(false)
  const abortControllerRef = useRef<AbortController | null>(null)

  const orderWindowOpen = useMemo(() => true, [])

  const fetchCategories = useCallback(async () => {
    try {
      setCategoriesLoading(true)
      
      const response = await productsApi.getAll({ limit: 1000 })
      
      if (response.success && response.data) {
        const categoryMap = new Map<string, { name: string; count: number }>()
        
        response.data.forEach((product: any) => {
          const categoryType = product.category_type || 'uncategorized'
          const categoryName = formatCategoryName(categoryType)
          
          if (categoryMap.has(categoryType)) {
            const existing = categoryMap.get(categoryType)!
            categoryMap.set(categoryType, { ...existing, count: existing.count + 1 })
          } else {
            categoryMap.set(categoryType, { name: categoryName, count: 1 })
          }
        })

        const categoriesArray: Category[] = [
          { name: "All Items", slug: "all", productCount: response.pagination?.total || 0 }
        ]

        categoryMap.forEach((value, key) => {
          categoriesArray.push({
            name: value.name,
            slug: key,
            productCount: value.count
          })
        })

        categoriesArray.sort((a, b) => {
          if (a.slug === 'all') return -1
          if (b.slug === 'all') return 1
          return b.productCount - a.productCount
        })

        setCategories(categoriesArray)
      }
    } catch (error) {
      console.error("Error fetching categories:", error)
      // Fallback categories
      setCategories([
        { name: "All Items", slug: "all", productCount: 0 },
        { name: "Poultry & Fish", slug: "poultry_fish", productCount: 0 },
        { name: "Grains", slug: "grains", productCount: 0 },
        { name: "Vegetables", slug: "vegetables", productCount: 0 },
      ])
    } finally {
      setCategoriesLoading(false)
    }
  }, [])

  const formatCategoryName = (categoryType: string): string => {
    const nameMap: Record<string, string> = {
      'poultry_fish': 'Poultry & Fish',
      'grains': 'Grains',
      'vegetables': 'Vegetables',
      'egg': 'Eggs',
      'yam': 'Yam',
      'fruit': 'Fruits',
      'canned': 'Canned Products',
      'uncategorized': 'Other'
    }
    return nameMap[categoryType] || categoryType.charAt(0).toUpperCase() + categoryType.slice(1)
  }

  // Only fetch cart count if user is logged in
  const fetchCartCount = useCallback(async () => {
    if (cartFetchInProgress.current || !isLoggedIn) {
      return
    }

    try {
      cartFetchInProgress.current = true
      
      const response = await ordersApi.getCartCount()

      if (response.success && response.data) {
        const count = response.data.total_items || response.data.count || 0
        setCartItemCount(count)
      } else {
        setCartItemCount(0)
      }
    } catch (error: any) {
      if (error.name !== 'AbortError') {
        console.error("Error fetching cart count:", error)
        setCartItemCount(0)
      }
    } finally {
      cartFetchInProgress.current = false
    }
  }, [isLoggedIn])

  const performSearch = useCallback(async (query: string) => {
    if (!query.trim()) {
      return null
    }

    try {
      setIsSearching(true)
      const response = await productsApi.search(query, 20)
      
      if (response.success && response.data) {
        return response.data
      }
      return []
    } catch (error) {
      console.error("Search error:", error)
      return []
    } finally {
      setIsSearching(false)
    }
  }, [])

  const fetchProducts = useCallback(
    async (page: number, category: string = "all", search: string = "") => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }

      abortControllerRef.current = new AbortController()

      try {
        setLoading(true)

        if (search.trim()) {
          const searchResults = await performSearch(search)
          if (searchResults) {
            const processedProducts = searchResults.map(processProduct)
            setProducts(processedProducts)
            setPagination({
              page: 1,
              limit: 20,
              total: processedProducts.length,
              totalPages: 1,
              hasNextPage: false,
              hasPreviousPage: false,
            })
            return
          }
        }

        const params: any = {
          page,
          limit: 20,
        }

        if (category !== "all") {
          params.category_type = category
        }

        const response = await productsApi.getAll(params)

        if (response.success && response.data) {
          const processedProducts = response.data.map(processProduct)
          setProducts(processedProducts)
          setPagination(
            response.pagination || {
              page,
              limit: 20,
              total: processedProducts.length,
              totalPages: 1,
              hasNextPage: false,
              hasPreviousPage: false,
            }
          )
        } else {
          setProducts([])
          toast({
            title: "Error",
            description: response.error || "Failed to load products",
            variant: "destructive",
          })
        }
      } catch (error: any) {
        if (error.name !== 'AbortError') {
          console.error("Fetch error:", error)
          setProducts([])
          toast({
            title: "Error",
            description: "Failed to load products. Please refresh the page.",
            variant: "destructive",
          })
        }
      } finally {
        setLoading(false)
      }
    },
    [performSearch, toast]
  )

  const processProduct = (product: any): Product => {
    const availablePurchaseOptions = product.available_purchase_options || 
      product.product_purchase_options?.filter((po: PurchaseOption) => po.is_available) || []

    const prices = availablePurchaseOptions.map((po: PurchaseOption) => parseFloat(po.price as any))
    const minPrice = prices.length > 0 ? Math.min(...prices) : product.base_price
    const maxPrice = prices.length > 0 ? Math.max(...prices) : product.base_price

    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      short_description: product.short_description,
      main_image_url: product.main_image_url,
      base_price: product.base_price,
      is_heavy: product.is_heavy,
      supports_grinding: product.supports_grinding,
      availability_status: product.availability_status,
      featured: product.featured,
      category_type: product.category_type,
      product_purchase_options: product.product_purchase_options || [],
      available_purchase_options: availablePurchaseOptions,
      categories: product.categories || { name: "Uncategorized", slug: "uncategorized" },
      min_price: minPrice,
      max_price: maxPrice,
      price_range: formatPriceRange(minPrice, maxPrice),
    }
  }

  useEffect(() => {
    if (!isMountedRef.current) {
      isMountedRef.current = true
      
      fetchCategories()
      // Only fetch cart count if logged in
      if (isLoggedIn) {
        fetchCartCount()
      }
      fetchProducts(1, "all", "")
    }

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [fetchCategories, fetchCartCount, fetchProducts, isLoggedIn])

  useEffect(() => {
    if (isMountedRef.current) {
      fetchProducts(currentPage, selectedCategory, searchQuery)
    }
  }, [currentPage, selectedCategory, searchQuery, fetchProducts])

  // Only set up cart refresh listeners if logged in
  useEffect(() => {
    if (!isLoggedIn) return

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchCartCount()
      }
    }

    const handleFocus = () => {
      fetchCartCount()
    }

    document.addEventListener("visibilitychange", handleVisibilityChange)
    window.addEventListener("focus", handleFocus)

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange)
      window.removeEventListener("focus", handleFocus)
    }
  }, [fetchCartCount, isLoggedIn])

  useEffect(() => {
    if (cartAnimations.length > 0) {
      const timer = setTimeout(() => {
        setCartAnimations([])
      }, 650)
      return () => clearTimeout(timer)
    }
  }, [cartAnimations])

  const triggerCartBounce = useCallback(() => {
    setCartBounce(true)
    setTimeout(() => setCartBounce(false), 600)
  }, [])

  // Modified handleAddToCart - redirect to login if not authenticated
  const handleAddToCart = async (productId: string, quantity: number, purchaseOptionId?: string, event?: React.MouseEvent) => {
    // Check if user is logged in first
    if (!isLoggedIn) {
      toast({
        title: "Login Required",
        description: "Please log in to add items to your cart.",
        variant: "default",
      })
      // Redirect to login with return URL
      router.push(`/auth/login?redirect=/dashboard`)
      return
    }

    const authToken = localStorage.getItem("auth_token")
    
    if (!authToken) {
      toast({
        title: "Authentication Required",
        description: "Please log in to add items to your cart.",
        variant: "destructive",
      })
      router.push(`/auth/login?redirect=/dashboard`)
      return
    }

    const product = products.find((p) => p.id === productId)
    if (!product) {
      toast({
        title: "Error",
        description: "Product not found.",
        variant: "destructive",
      })
      return
    }

    const clickX = event?.clientX || window.innerWidth / 2
    const clickY = event?.clientY || window.innerHeight / 2

    try {
      setAddingToCart(productId)

      const selectedPurchaseOptionId = purchaseOptionId || product.available_purchase_options[0]?.id

      if (!selectedPurchaseOptionId) {
        toast({
          title: "Error",
          description: "No purchase options available for this product.",
          variant: "destructive",
        })
        return
      }

      const selectedPurchaseOption = product.available_purchase_options.find((po) => po.id === selectedPurchaseOptionId)

      const response = await ordersApi.addToCart({
        product_id: productId,
        purchase_option_id: selectedPurchaseOptionId,
        quantity: quantity,
        needs_grinding: product.supports_grinding && product.category_type === 'poultry_fish',
      })

      if (response.success) {
        const cartItem = response.data?.cart_item
        const productName = cartItem?.products?.name || product.name
        const purchaseOptionData = cartItem?.product_purchase_options
        const optionName = purchaseOptionData?.measurement_units?.display_name || selectedPurchaseOption?.measurement_units?.display_name || 'Unit'
        
        setCartAnimations([...cartAnimations, { id: `${Date.now()}`, x: clickX, y: clickY }])
        triggerCartBounce()
        
        setCartItemCount(prev => prev + quantity)
        
        setTimeout(() => {
          fetchCartCount()
        }, 100)
        
        toast({
          title: "Added to cart!",
          description: `${quantity} ${optionName}${quantity > 1 ? "s" : ""} of ${productName} added to your cart.`,
        })
      } else {
        throw new Error(response.error || "Failed to add to cart")
      }
    } catch (error: any) {
      console.error("Error adding to cart:", error)
      
      fetchCartCount()
      
      if (error?.message?.includes("401") || error?.message?.includes("Unauthorized")) {
        toast({
          title: "Session Expired",
          description: "Your session has expired. Please log in again.",
          variant: "destructive",
        })
        localStorage.removeItem("auth_token")
        router.push(`/auth/login?redirect=/dashboard`)
      } else if (error?.message?.includes("out of stock") || error?.message?.includes("stock")) {
        toast({
          title: "Out of Stock",
          description: "This product is currently out of stock.",
          variant: "destructive",
        })
      } else {
        toast({
          title: "Cart Error",
          description: error?.message || "Failed to add item to cart. Please try again.",
          variant: "destructive",
        })
      }
    } finally {
      setAddingToCart(null)
    }
  }

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query)
  }, [])

  const handlePageChange = useCallback((newPage: number) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      setCurrentPage(newPage)
      window.scrollTo({ top: 0, behavior: "smooth" })
    }
  }, [pagination.totalPages])

  const handleCategoryChange = useCallback((categorySlug: string) => {
    setSelectedCategory(categorySlug)
    setCurrentPage(1)
    setSearchQuery("")
  }, [])

  const handleLocationSelect = (locationSlug: string) => {
    const locationName = locationSlug.split('-').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ')
    
    const location = {
      slug: locationSlug,
      name: locationName
    }
    setUserLocation(location)
    
    // Refresh products for the new location if needed
    fetchProducts(currentPage, selectedCategory, searchQuery)
  }

  const handleLocationChange = () => {
    setShowLocationModal(true)
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Location Checking Overlay */}
      {locationLoading && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="text-center bg-white rounded-lg p-8 shadow-lg">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
            <p className="text-lg font-medium">Checking your location...</p>
            <p className="text-sm text-muted-foreground mt-2">Setting up your shopping experience</p>
          </div>
        </div>
      )}

      <DashboardNavbar 
        selectedLocation={userLocation?.name || "Select Location"} 
        cartItemCount={cartItemCount} 
        onSearch={handleSearch}
        cartBounce={cartBounce}
        onLocationChange={handleLocationChange}
      />

      {/* Location Modal */}
      <LocationModal
        isOpen={showLocationModal}
        onClose={() => setShowLocationModal(false)}
        onLocationSelect={handleLocationSelect}
      />

      {cartAnimations.map((anim) => (
        <CartFloatingIcon key={anim.id} position={{ x: anim.x, y: anim.y }} />
      ))}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Show location prompt if user hasn't set location */}
        {!locationLoading && !userLocation && (
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg animate-fade-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <MapPin className="h-5 w-5 text-blue-600" />
                <div>
                  <p className="font-medium text-blue-900">Select your location</p>
                  <p className="text-sm text-blue-700">Choose where you want your groceries delivered</p>
                </div>
              </div>
              <Button 
                onClick={handleLocationChange}
                size="sm"
                className="bg-blue-600 hover:bg-blue-700"
              >
                Select Location
              </Button>
            </div>
          </div>
        )}

        <div className="mb-8 animate-fade-in">
          <div className="text-center mb-6">
            <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2">
              Welcome to Quick Market{userLocation && ` - ${userLocation.name}`}
            </h1>
            <div className="flex items-center justify-center space-x-2 mb-4">
              <Clock className="h-5 w-5 text-primary" />
              {orderWindowOpen ? (
                <Badge variant="default" className="bg-green-600 hover:bg-green-700 transition-all">
                  Order window is OPEN - Place orders now!
                </Badge>
              ) : (
                <Badge variant="secondary" className="transition-all">Order window CLOSED - Next window opens Sunday</Badge>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4 text-sm bg-yellow-100 px-4 py-2 rounded-md font-bold text-yellow-900 transition-all hover:shadow-md">
              <div className="flex items-center space-x-1">
                <MapPin className="h-4 w-4" />
                <span>Serving 5 Lagos Areas</span>
              </div>
              <div className="flex items-center space-x-1">
                <TrendingDown className="h-4 w-4" />
                <span>Save up to 40%</span>
              </div>
              <div className="flex items-center space-x-1">
                <Truck className="h-4 w-4" />
                <span>Weekly Deliveries</span>
              </div>
            </div>
          </div>
          
          {isLoggedIn && user && !user.emailVerified && (
            <div className="flex flex-wrap items-center justify-center gap-4 text-sm bg-red-100 px-4 py-2 rounded-md font-bold text-red-900 animate-slide-in">
              <p className="font-medium text-center">Please verify your email address to place orders.</p>
              <Link href={"/auth/verify"} className="underline hover:text-red-700 transition-colors">Send Email</Link>
            </div>
          )}
        </div>

        <div className="mb-8 animate-slide-in">
          <div className="flex space-x-2 overflow-x-auto pb-2 scrollbar-hide">
            {categoriesLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-9 w-32 flex-shrink-0" />
              ))
            ) : (
              categories.map((category) => (
                <Button
                  key={category.slug}
                  variant={selectedCategory === category.slug ? "default" : "outline"}
                  onClick={() => handleCategoryChange(category.slug)}
                  className="whitespace-nowrap flex items-center gap-2 transition-all hover:scale-105"
                  size="sm"
                >
                  {category.name}
                  <Badge variant="secondary" className="text-xs">
                    {category.productCount}
                  </Badge>
                </Button>
              ))
            )}
          </div>
        </div>

        {searchQuery && (
          <div className="mb-4 text-sm text-muted-foreground animate-fade-in">
            {isSearching ? (
              <span>Searching for "{searchQuery}"...</span>
            ) : (
              <span>
                Showing results for "{searchQuery}" 
                {products.length > 0 && ` (${products.length} ${products.length === 1 ? 'product' : 'products'})`}
              </span>
            )}
          </div>
        )}

        <div className="mb-8">
          {loading || isSearching ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {Array.from({ length: 8 }).map((_, i) => (
                <Card key={i} className="animate-pulse">
                  <CardContent className="p-4">
                    <Skeleton className="aspect-square mb-3 rounded-lg" />
                    <Skeleton className="h-4 mb-2" />
                    <Skeleton className="h-3 w-20 mb-2" />
                    <div className="flex justify-between items-center mb-3">
                      <Skeleton className="h-6 w-16" />
                      <Skeleton className="h-5 w-16" />
                    </div>
                    <Skeleton className="h-8 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : products.length > 0 ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {products.map((product, index) => (
                  <div
                    key={product.id}
                    className="animate-fade-in-up"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <ProductCard
                      product={product}
                      selectedLocation={userLocation?.name || "Select Location"}
                      onAddToCart={handleAddToCart}
                      isOrderWindowOpen={orderWindowOpen}
                      isAddingToCart={addingToCart === product.id}
                    />
                  </div>
                ))}
              </div>

              {!searchQuery && pagination.totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-2 animate-fade-in">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={!pagination.hasPreviousPage}
                    className="transition-all hover:scale-105"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>

                  <div className="flex items-center gap-1">
                    {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
                      .filter((page) => {
                        const distance = Math.abs(page - currentPage)
                        return distance === 0 || distance === 1 || page === 1 || page === pagination.totalPages
                      })
                      .map((page, index, array) => {
                        const showEllipsis = index > 0 && page - array[index - 1] > 1
                        return (
                          <div key={page} className="flex items-center">
                            {showEllipsis && <span className="px-2 text-muted-foreground">...</span>}
                            <Button
                              variant={page === currentPage ? "default" : "outline"}
                              size="sm"
                              onClick={() => handlePageChange(page)}
                              className="w-10 transition-all hover:scale-105"
                            >
                              {page}
                            </Button>
                          </div>
                        )
                      })}
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={!pagination.hasNextPage}
                    className="transition-all hover:scale-105"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              )}

              <div className="mt-4 text-center text-sm text-muted-foreground animate-fade-in">
                Showing {products.length} of {pagination.total} products
              </div>
            </>
          ) : (
            <div className="text-center py-12 animate-fade-in">
              <div className="text-muted-foreground mb-4">
                <Users className="h-12 w-12 mx-auto mb-4" />
                <p className="text-lg">No products found</p>
                {searchQuery ? (
                  <p className="text-sm">No results for "{searchQuery}". Try a different search term.</p>
                ) : (
                  <p className="text-sm">Try adjusting your category filter</p>
                )}
              </div>
              {searchQuery && (
                <Button 
                  variant="outline" 
                  onClick={() => setSearchQuery("")}
                  className="mt-4"
                >
                  Clear Search
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {cartItemCount > 0 && isLoggedIn && (
        <div className="fixed bottom-4 left-4 right-4 md:hidden z-50 animate-slide-up">
          <Button 
            className="w-full h-12 text-base font-semibold shadow-lg transition-all hover:scale-105 active:scale-95" 
            onClick={() => router.push("/cart")}
          >
            <ShoppingCart className="h-5 w-5 mr-2" />
            View Cart ({cartItemCount} items)
          </Button>
        </div>
      )}

      <style jsx global>{`
        @keyframes fade-in {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes slide-in {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes fade-in-up {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes slide-up {
          from {
            opacity: 0;
            transform: translateY(100%);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-fade-in {
          animation: fade-in 0.3s ease-out;
        }

        .animate-slide-in {
          animation: slide-in 0.4s ease-out;
        }

        .animate-fade-in-up {
          animation: fade-in-up 0.4s ease-out forwards;
          opacity: 0;
        }

        .animate-slide-up {
          animation: slide-up 0.3s ease-out;
        }

        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }

        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </div>
  )
}

const formatPriceRange = (min: number, max: number) => {
  if (min === max) {
    return `₦${min.toLocaleString()}`
  }
  return `₦${min.toLocaleString()} - ₦${max.toLocaleString()}`
}

export default function DashboardPage() {
  return <DashboardContent />
}