// lib/subscription.ts

import { auth } from "./auth"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'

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
      ...(token && { 'Authorization': `Bearer ${token}` })
    }
  }

  /**
   * Get all subscription packages with pricing
   */
  async getPackages(): Promise<ApiResponse<SubscriptionPackage[]>> {
    try {
      console.log('[SubscriptionAPI] Fetching packages...')
      const response = await fetch(`${API_BASE_URL}/subscriptions/packages`, {
        method: 'GET',
        headers: this.getHeaders(),
      })

      if (!response.ok) {
        console.error('[SubscriptionAPI] Packages fetch failed:', response.status, response.statusText)
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      console.log('[SubscriptionAPI] Packages response:', data)
      return data
    } catch (error) {
      console.error('[SubscriptionAPI] Get packages error:', error)
      return {
        success: false,
        error: 'Failed to fetch subscription packages'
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
      const response = await fetch(`${API_BASE_URL}/subscriptions/my-subscription`, {
        method: 'GET',
        headers: this.getHeaders(),
      })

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
      return {
        success: false,
        error: 'Failed to fetch subscription'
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
      const response = await fetch(`${API_BASE_URL}/subscriptions/initialize-payment`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(data)
      })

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
        error: 'Failed to initialize payment'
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
      const response = await fetch(`${API_BASE_URL}/subscriptions/cancel`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({ subscription_id: subscriptionId })
      })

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
        error: 'Failed to cancel subscription'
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
      const response = await fetch(`${API_BASE_URL}/subscriptions/renew`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({ 
          subscription_id: subscriptionId,
          payment_reference: paymentReference 
        })
      })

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
        error: 'Failed to renew subscription'
      }
    }
  }

  /**
   * Verify payment (for webhook/callback)
   */
  async verifyPayment(reference: string): Promise<ApiResponse> {
    try {
      console.log('[SubscriptionAPI] Verifying payment:', reference)
      const response = await fetch(`${API_BASE_URL}/subscriptions/verify-payment`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({ reference })
      })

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
        error: 'Failed to verify payment'
      }
    }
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