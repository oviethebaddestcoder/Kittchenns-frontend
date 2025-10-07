import { apiClient, type ApiResponse } from "./clients"
import type { Product, PenSize } from "./types"

export interface ProductFilters {
  page?: number
  limit?: number
  category?: string
  subcategory?: string
  minPrice?: number
  maxPrice?: number
  availability?: "available" | "out_of_stock" | "pre_order"
  featured?: boolean
  is_heavy?: boolean
  supports_grinding?: boolean
  sortBy?: "created_at" | "name" | "base_price" | "stock_quantity"
  sortOrder?: "asc" | "desc"
}

export interface Category {
  id: string
  name: string
  slug: string
  description?: string
  productCount?: number
}

export const productsApi = {
  // Get all products with filters
  getAll: async (filters?: ProductFilters): Promise<ApiResponse<Product[]>> => {
    console.log("[v0] Fetching products with filters:", filters)
    return apiClient.get("/products", filters)
  },

  // Get product by ID
  getById: async (id: string): Promise<ApiResponse<Product>> => {
    return apiClient.get(`/products/${id}`)
  },

  // Get product by slug
  getBySlug: async (slug: string): Promise<ApiResponse<Product>> => {
    console.log("[v0] Fetching product by slug:", slug)
    return apiClient.get(`/products/slug/${slug}`)
  },

  getCategories: async (): Promise<ApiResponse<Category[]>> => {
    console.log("[v0] Fetching categories")
    const response = await apiClient.get("/categories")

    // If categories endpoint doesn't exist (404), return empty array
    if (!response.success && response.error?.includes("404")) {
      console.warn("[v0] Categories endpoint not found, returning empty array")
      return {
        success: true,
        data: [],
        message: "Categories endpoint not available",
      }
    }

    return response
  },

  // Get product pen sizes
  getPenSizes: async (productId: string): Promise<ApiResponse<PenSize[]>> => {
    return apiClient.get(`/products/${productId}/pen-sizes`)
  },

  // Calculate product price
  calculatePrice: async (
    productId: string,
    data: {
      pen_size_id: string
      quantity: number
      needs_grinding: boolean
    },
  ): Promise<ApiResponse<any>> => {
    return apiClient.post(`/products/${productId}/calculate-price`, data)
  },

  // Search products
  search: async (term: string, limit?: number): Promise<ApiResponse<Product[]>> => {
    return apiClient.get(`/products/search/${term}`, { limit })
  },

  // Get featured products
  getFeatured: async (limit?: number): Promise<ApiResponse<Product[]>> => {
    return apiClient.get("/products/featured", { limit })
  },

  // Get products by category
  getByCategory: async (categorySlug: string, filters?: ProductFilters): Promise<ApiResponse<Product[]>> => {
    console.log("[v0] Fetching products by category:", categorySlug)
    return apiClient.get(`/products/category/${categorySlug}`, filters)
  },

  // Get heavy products
  getHeavyProducts: async (): Promise<ApiResponse<Product[]>> => {
    return apiClient.get("/products/heavy")
  },

  // Get grindable products
  getGrindableProducts: async (): Promise<ApiResponse<Product[]>> => {
    return apiClient.get("/products/grindable")
  },
}
