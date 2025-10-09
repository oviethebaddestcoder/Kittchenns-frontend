// API Client Configuration
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api"

export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  message?: string
  error?: string
  pagination?: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNextPage: boolean
    hasPreviousPage: boolean
  }
}

class ApiClient {
  private baseURL: string

  constructor(baseURL: string) {
    this.baseURL = baseURL
  }

  private getAuthToken(): string | null {
    if (typeof window === "undefined") return null
    return localStorage.getItem("auth_token")
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
    const token = this.getAuthToken()

    const headers: HeadersInit = {
      "Content-Type": "application/json",
      "ngrok-skip-browser-warning": "true",
      ...options.headers,
    }

    if (token) {
      headers["Authorization"] = `Bearer ${token}`
    }

    try {
      console.log("[v0] API Request:", {
        url: `${this.baseURL}${endpoint}`,
        method: options.method || "GET",
        hasToken: !!token,
      })

      const response = await fetch(`${this.baseURL}${endpoint}`, {
        ...options,
        headers,
      })

      if (!response.ok) {
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`

        // Try to parse error as JSON
        const contentType = response.headers.get("content-type")
        if (contentType && contentType.includes("application/json")) {
          try {
            const errorData = await response.json()
            errorMessage = errorData.message || errorData.error || errorMessage
          } catch {
            // JSON parsing failed, use status text
          }
        } else {
          // Backend returned HTML or other non-JSON response
          console.error("[v0] Backend returned non-JSON response:", await response.text())
          errorMessage = `Backend error: Expected JSON but received ${contentType || "unknown"} response`
        }

        throw new Error(errorMessage)
      }

      const data = await response.json()
      console.log("[v0] API Response:", {
        status: response.status,
        ok: response.ok,
        hasData: !!data,
      })

      return data
    } catch (error) {
      console.error("[v0] API request failed:", {
        endpoint,
        error: error instanceof Error ? error.message : "Unknown error",
      })

      if (error instanceof TypeError && error.message === "Failed to fetch") {
        return {
          success: false,
          error: "Cannot connect to backend. Please ensure your backend server is running and CORS is configured.",
        }
      }

      if (error instanceof Error && error.message.includes("Expected JSON")) {
        return {
          success: false,
          error: "Backend configuration error. The API is not returning valid JSON responses.",
        }
      }

      return {
        success: false,
        error: error instanceof Error ? error.message : "Request failed",
      }
    }
  }

  async get<T>(endpoint: string, params?: Record<string, any>): Promise<ApiResponse<T>> {
    const queryString = params ? "?" + new URLSearchParams(params).toString() : ""
    return this.request<T>(`${endpoint}${queryString}`, { method: "GET" })
  }

  async post<T>(endpoint: string, body?: any): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: "POST",
      body: JSON.stringify(body),
    })
  }

  async put<T>(endpoint: string, body?: any): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: "PUT",
      body: JSON.stringify(body),
    })
  }

  async delete<T>(endpoint: string): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: "DELETE" })
  }
}

export const apiClient = new ApiClient(API_BASE_URL)
