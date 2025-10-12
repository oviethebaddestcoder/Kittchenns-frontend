"use client"

import { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { ToastContainer } from "@/components/ui/toast"
import { useToast } from "@/hooks/use-toast"
import { auth } from "@/lib/auth"
import { GoogleSignInButton } from "@/app/auth/google"
import { PasswordInput } from "@/components/password-toggle"

interface SignInFormData {
  email: string
  password: string
  rememberMe: boolean
}

interface FormErrors {
  email?: string
  password?: string
}

// Memoized validation
const validateSignInForm = (data: SignInFormData): FormErrors => {
  const errors: FormErrors = {}

  if (!data.email) {
    errors.email = "Email is required"
  } else if (!/\S+@\S+\.\S+/.test(data.email)) {
    errors.email = "Please enter a valid email address"
  }

  if (!data.password) {
    errors.password = "Password is required"
  }

  return errors
}

// Memoized network error detection
const isNetworkError = (error: unknown): boolean => {
  if (typeof window === 'undefined') return false
  
  return (
    (error instanceof TypeError) || 
    (error instanceof Error && (
      error.message?.includes('fetch') ||
      error.message?.includes('network') ||
      error.message?.includes('internet')
    )) ||
    !navigator.onLine
  )
}

export default function SignInPage() {
  const [formData, setFormData] = useState<SignInFormData>({
    email: "",
    password: "",
    rememberMe: false,
  })
  const [errors, setErrors] = useState<FormErrors>({})
  const [isLoading, setIsLoading] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const { toasts, addToast, removeToast } = useToast()
  const router = useRouter()

  // Memoized input handler
  const handleInputChange = useCallback((field: keyof SignInFormData, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }, [errors])

  // Memoized link click handler
  const handleLinkClick = useCallback((e: React.MouseEvent) => {
    if (isLoading) {
      e.preventDefault()
    }
  }, [isLoading])

  // Memoized form submission
  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault()

    const validationErrors = validateSignInForm(formData)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setIsLoading(true)

    try {
      const { rememberMe, ...submitData } = formData
      const apiUrl = process.env.NEXT_PUBLIC_API_BASE_URL

      if (!apiUrl) {
        throw new Error("Service temporarily unavailable. Please try again later.")
      }

      // Simple fetch with timeout using Promise.race
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 15000)

      const response = await fetch(`${apiUrl}/auth/login`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
        },
        body: JSON.stringify(submitData),
        signal: controller.signal
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        if (response.status === 0 || response.status >= 500) {
          throw new Error("Service temporarily unavailable. Please try again.")
        }
        
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData?.message || `Error: ${response.status}`)
      }

      const responseData = await response.json()

      if (responseData.success && responseData.data?.token) {
        auth.setToken(responseData.data.token)

        addToast({
          type: "success",
          title: "Welcome back!",
          description: responseData.message || "Signed in successfully.",
        })

        setRetryCount(0)

        // Use push directly instead of setTimeout
        if (responseData.data?.user?.role === "admin") {
          router.push("/admin")
        } else {
          router.push("/dashboard")
        }
      } else {
        if (responseData.data?.requiresVerification) {
          addToast({
            type: "error",
            title: "Email Not Verified",
            description: responseData.message || "Please verify your email before logging in.",
          })
          router.push("/auth/verify")
        } else {
          throw new Error(responseData?.message || "Invalid email or password")
        }
      }
    } catch (error: unknown) {
      console.error("Sign in error:", error)
      
      let errorMessage = "Invalid email or password. Please try again."
      let showRetry = false

      if (isNetworkError(error)) {
        errorMessage = "Network issue. Please check your connection and try again."
        showRetry = true
      } else if (error instanceof Error) {
        if (error.name === 'AbortError') {
          errorMessage = "Request timed out. Please try again."
          showRetry = true
        } else {
          errorMessage = error.message
        }
      }

      addToast({
        type: "error",
        title: "Sign in failed",
        description: errorMessage,
      })

      if (showRetry && retryCount < 2) {
        const newRetryCount = retryCount + 1
        setRetryCount(newRetryCount)
        setTimeout(() => handleSubmit(e), 2000)
      } else if (retryCount >= 2) {
        setRetryCount(0)
      }
    } finally {
      setIsLoading(false)
    }
  }, [formData, retryCount, addToast, router])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      setErrors({})
      setRetryCount(0)
    }
  }, [])

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight text-foreground">Welcome back</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {retryCount > 0 ? `Attempt ${retryCount + 1} of 3` : "Sign in to your account"}
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Sign In</CardTitle>
            <CardDescription>
              {isLoading ? "Signing you in..." : "Enter your credentials"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange("email", e.target.value)}
                  className={errors.email ? "border-destructive" : ""}
                  disabled={isLoading}
                  placeholder="Enter your email"
                />
                {errors.email && (
                  <p className="text-sm text-destructive">{errors.email}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <PasswordInput
                  id="password"
                  value={formData.password}
                  onChange={(e) => handleInputChange("password", e.target.value)}
                  className={errors.password ? "border-destructive" : ""}
                  disabled={isLoading}
                  placeholder="Enter your password"
                />
                {errors.password && (
                  <p className="text-sm text-destructive">{errors.password}</p>
                )}
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="rememberMe"
                    checked={formData.rememberMe}
                    onCheckedChange={(checked) => handleInputChange("rememberMe", checked as boolean)}
                    disabled={isLoading}
                  />
                  <Label htmlFor="rememberMe" className="text-sm">
                    Remember me
                  </Label>
                </div>
                <Link 
                  href="/auth/forgot-password" 
                  className="text-sm text-primary hover:underline"
                  onClick={handleLinkClick}
                >
                  Forgot password?
                </Link>
              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <span className="animate-spin mr-2">⟳</span>
                    {retryCount > 0 ? `Retrying...` : "Signing in..."}
                  </>
                ) : (
                  "Sign in"
                )}
              </Button>

              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">
                    Or continue with
                  </span>
                </div>
              </div>

              <GoogleSignInButton mode="signin" disabled={isLoading} />
            </form>

            <div className="mt-6 text-center">
              <p className="text-sm text-muted-foreground">
                Don&apos;t have an account?{" "}
                <Link 
                  href="/auth/signup" 
                  className="text-primary hover:underline"
                  onClick={handleLinkClick}
                >
                  Sign up
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <ToastContainer toasts={toasts} onClose={removeToast} />
    </div>
  )
}