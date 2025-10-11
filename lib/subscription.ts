import { auth } from "./auth"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL

interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
  metadata?: any
}

interface PackagePricing {
  pricing_id: string
  location: string
  price: number
  formatted_location: string
  created_at: string
}

interface SubscriptionPackage {
  id: string
  name: string
  display_name: string
  description: string
  slots: number
  max_quantity_per_item: number
  is_unlimited: boolean
  is_active: boolean
  benefits: string[]
  pricing: PackagePricing[]
  min_price: number
  max_price: number
  total_locations: number
  created_at: string
  updated_at: string
}

interface UserSubscription {
  id: string
  user_id: string
  package_id: string
  location: string
  status: 'active' | 'expired' | 'cancelled'
  price_paid: number
  starts_at: string
  expires_at: string
  payment_reference: string
  auto_renew: boolean
  slots_used: number
  created_at: string
  updated_at: string
  packages: {
    id: string
    name: string
    display_name: string
    description: string
    slots: number
    max_quantity_per_item: number
  }
}

interface InitializePaymentRequest {
  package_id: string
  location: string
  auto_renew?: boolean
}

interface InitializePaymentResponse {
  authorization_url: string
  reference: string
  amount: number
  package: string
}

class SubscriptionAPI {
  private getHeaders() {
    const token = auth.getToken() 
    console.log('[SubscriptionAPI] Token status:', {
      hasToken: !!token,
      tokenLength: token?.length || 0,
      tokenPreview: token ? `${token.substring(0, 10)}...` : 'none'
    })
    
    return {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` })
    }
  }

  /**
   * Enhanced fetch wrapper to handle CORS and ngrok issues
   */
  private async enhancedFetch(url: string, options: RequestInit = {}): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

    // Remove credentials for CORS compatibility and only use minimal headers
    const fetchOptions: RequestInit = {
      ...options,
      signal: controller.signal,
      mode: 'cors', // Keep as cors but don't use credentials
      credentials: 'same-origin', // Change from 'include' to avoid the wildcard issue
      headers: {
        ...this.getHeaders(),
        ...options.headers,
      }
    };

    // For ngrok URLs, use a more compatible approach
    if (this.isNgrokUrl(url)) {
      // Use only the essential ngrok header, remove others that cause preflight issues
      fetchOptions.headers = {
        ...fetchOptions.headers,
        'ngrok-skip-browser-warning': 'true',
        // Remove problematic headers that require preflight
      };
      
      // For simple GET requests, we can try to avoid preflight
      if (options.method === 'GET' || !options.method) {
        // Keep headers minimal to avoid preflight
        fetchOptions.headers = {
          'Accept': 'application/json',
          'ngrok-skip-browser-warning': 'true',
          ...(this.getHeaders().Authorization && { 
            'Authorization': this.getHeaders().Authorization 
          })
        };
      }
    }

    try {
      console.log(`[SubscriptionAPI] Making request to: ${url}`);
      const response = await fetch(url, fetchOptions);
      clearTimeout(timeoutId);

      // Handle CORS errors
      if (response.type === 'opaque' || response.status === 0) {
        throw new Error('CORS policy blocked the request');
      }

      return response;
    } catch (error) {
      clearTimeout(timeoutId);
      
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          throw new Error('Request timeout - please check your connection');
        } else if (error.message.includes('CORS') || error.message.includes('Failed to fetch')) {
          throw new Error('Connection blocked by browser security. Please try again or contact support.');
        }
      }
      
      throw error;
    }
  }

  /**
   * Check if URL is ngrok and apply specific fixes
   */
  private isNgrokUrl(url: string): boolean {
    return url.includes('ngrok') || url.includes('ngrok-free.app');
  }

  /**
   * Get all subscription packages with pricing
   */
  async getPackages(): Promise<ApiResponse<SubscriptionPackage[]>> {
    try {
      console.log('[SubscriptionAPI] Fetching packages...')
      
      const url = `${API_BASE_URL}/subscriptions/packages`;
      
      // Use minimal approach for GET requests to avoid preflight
      const fetchOptions: RequestInit = {
        method: 'GET',
      };

      const response = await this.enhancedFetch(url, fetchOptions);

      if (!response.ok) {
        console.error('[SubscriptionAPI] Packages fetch failed:', response.status, response.statusText)
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      console.log('[SubscriptionAPI] Packages response:', data)
      return data
    } catch (error) {
      console.error('[SubscriptionAPI] Get packages error:', error)
      
      // Try alternative approach without custom headers
      try {
        return await this.trySimpleRequest('packages');
      } catch (fallbackError) {
        return {
          success: false,
          error: this.getUserFriendlyError(error)
        }
      }
    }
  }

  /**
   * Get user's current subscription
   */
  async getUserSubscription(): Promise<ApiResponse<UserSubscription>> {
    try {
      const token = auth.getToken()
      
      if (!token) {
        console.warn('[SubscriptionAPI] No auth token available for subscription request')
        return {
          success: false,
          error: 'Authentication required. Please log in.'
        }
      }

      console.log('[SubscriptionAPI] Fetching user subscription...')
      const url = `${API_BASE_URL}/subscriptions/my-subscription`;
      
      const fetchOptions: RequestInit = {
        method: 'GET',
      };

      const response = await this.enhancedFetch(url, fetchOptions);

      if (!response.ok) {
        console.error('[SubscriptionAPI] Subscription fetch failed:', response.status, response.statusText)
        
        if (response.status === 401) {
          // Token expired or invalid
          auth.removeToken()
          return {
            success: false,
            error: 'Authentication expired. Please login again.'
          }
        }
        
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      console.log('[SubscriptionAPI] Subscription response:', data)
      return data
    } catch (error) {
      console.error('[SubscriptionAPI] Get user subscription error:', error)
      
      try {
        return await this.trySimpleRequest('my-subscription');
      } catch (fallbackError) {
        return {
          success: false,
          error: this.getUserFriendlyError(error)
        }
      }
    }
  }

  /**
   * Initialize subscription payment
   */
  async initializePayment(data: InitializePaymentRequest): Promise<ApiResponse<InitializePaymentResponse>> {
    try {
      const token = auth.getToken()
      
      if (!token) {
        console.warn('[SubscriptionAPI] No auth token for payment initialization')
        return {
          success: false,
          error: 'Authentication required. Please log in.'
        }
      }

      console.log('[SubscriptionAPI] Initializing payment...', data)
      const url = `${API_BASE_URL}/subscriptions/initialize-payment`;
      
      const fetchOptions: RequestInit = {
        method: 'POST',
        body: JSON.stringify(data)
      };

      const response = await this.enhancedFetch(url, fetchOptions);

      if (!response.ok) {
        console.error('[SubscriptionAPI] Payment initialization failed:', response.status, response.statusText)
        
        if (response.status === 401) {
          auth.removeToken()
          return {
            success: false,
            error: 'Authentication expired. Please login again.'
          }
        }
        
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      console.log('[SubscriptionAPI] Payment initialization response:', result)
      return result
    } catch (error) {
      console.error('[SubscriptionAPI] Initialize payment error:', error)
      return {
        success: false,
        error: this.getUserFriendlyError(error)
      }
    }
  }

  /**
   * Cancel subscription
   */
  async cancelSubscription(subscriptionId: string): Promise<ApiResponse> {
    try {
      const token = auth.getToken()
      
      if (!token) {
        return {
          success: false,
          error: 'Authentication required'
        }
      }

      console.log('[SubscriptionAPI] Cancelling subscription:', subscriptionId)
      const url = `${API_BASE_URL}/subscriptions/cancel`;
      
      const fetchOptions: RequestInit = {
        method: 'POST',
        body: JSON.stringify({ subscription_id: subscriptionId })
      };

      const response = await this.enhancedFetch(url, fetchOptions);

      if (!response.ok) {
        if (response.status === 401) {
          auth.removeToken()
          return {
            success: false,
            error: 'Authentication expired. Please login again.'
          }
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      console.log('[SubscriptionAPI] Cancel subscription response:', result)
      return result
    } catch (error) {
      console.error('[SubscriptionAPI] Cancel subscription error:', error)
      return {
        success: false,
        error: this.getUserFriendlyError(error)
      }
    }
  }

  /**
   * Renew subscription
   */
  async renewSubscription(subscriptionId: string, paymentReference: string): Promise<ApiResponse> {
    try {
      const token = auth.getToken()
      
      if (!token) {
        return {
          success: false,
          error: 'Authentication required'
        }
      }

      console.log('[SubscriptionAPI] Renewing subscription:', { subscriptionId, paymentReference })
      const url = `${API_BASE_URL}/subscriptions/renew`;
      
      const fetchOptions: RequestInit = {
        method: 'POST',
        body: JSON.stringify({ 
          subscription_id: subscriptionId,
          payment_reference: paymentReference 
        })
      };

      const response = await this.enhancedFetch(url, fetchOptions);

      if (!response.ok) {
        if (response.status === 401) {
          auth.removeToken()
          return {
            success: false,
            error: 'Authentication expired. Please login again.'
          }
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      console.log('[SubscriptionAPI] Renew subscription response:', result)
      return result
    } catch (error) {
      console.error('[SubscriptionAPI] Renew subscription error:', error)
      return {
        success: false,
        error: this.getUserFriendlyError(error)
      }
    }
  }

  /**
   * Verify payment (for webhook/callback)
   */
  async verifyPayment(reference: string): Promise<ApiResponse> {
    try {
      console.log('[SubscriptionAPI] Verifying payment:', reference)
      const url = `${API_BASE_URL}/subscriptions/verify-payment`;
      
      const fetchOptions: RequestInit = {
        method: 'POST',
        body: JSON.stringify({ reference })
      };

      const response = await this.enhancedFetch(url, fetchOptions);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      console.log('[SubscriptionAPI] Verify payment response:', result)
      return result
    } catch (error) {
      console.error('[SubscriptionAPI] Verify payment error:', error)
      return {
        success: false,
        error: this.getUserFriendlyError(error)
      }
    }
  }

  /**
   * Simple request without custom headers to avoid preflight
   */
  private async trySimpleRequest(endpoint: string): Promise<ApiResponse> {
    console.log(`[SubscriptionAPI] Trying simple request for: ${endpoint}`);
    
    try {
      const token = auth.getToken();
      const url = `${API_BASE_URL}/subscriptions/${endpoint}`;
      
      const headers: HeadersInit = {
        'Accept': 'application/json',
        'ngrok-skip-browser-warning': 'true',
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(url, {
        method: 'GET',
        headers,
        mode: 'cors',
        credentials: 'omit', // Don't send credentials to avoid wildcard issue
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`[SubscriptionAPI] Simple request failed for ${endpoint}:`, error);
      throw error;
    }
  }

  /**
   * Convert technical errors to user-friendly messages
   */
  private getUserFriendlyError(error: any): string {
    const errorMessage = error?.message || 'Unknown error occurred';
    
    if (errorMessage.includes('CORS') || errorMessage.includes('blocked')) {
      return 'Connection security issue. Please try refreshing the page or contact support if the problem continues.';
    }
    
    if (errorMessage.includes('timeout') || errorMessage.includes('AbortError')) {
      return 'Request timed out. Please check your internet connection and try again.';
    }
    
    if (errorMessage.includes('Failed to fetch')) {
      return 'Cannot connect to server. Please check your internet connection and try again.';
    }
    
    if (errorMessage.includes('ngrok')) {
      return 'Temporary service interruption. Please try again in a few moments.';
    }
    
    return 'An unexpected error occurred. Please try again.';
  }
}

export const subscriptionApi = new SubscriptionAPI()

export type {
  SubscriptionPackage,
  UserSubscription,
  PackagePricing,
  InitializePaymentRequest,
  InitializePaymentResponse
}