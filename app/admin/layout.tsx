"use client"

import type React from "react"
import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { ToastContainer } from "@/components/ui/toast"
import { useToast } from "@/hooks/use-toast"
import { validateSignInForm } from "@/lib/auth-validation"
import type { SignInFormData, FormErrors } from "@/lib/auth-types"
import useCrypto from "@/hooks/use-crypto"

import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Menu,
  X,
  Users,
  LogOut,
  Bell,
} from "lucide-react"
import { useAdminData } from "@/hooks/use-admin"
import { PasswordInput } from "@/components/password-toggle"

const navigation = [
  { name: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { name: "Products", href: "/admin/products", icon: Package },
  { name: "Orders", href: "/admin/orders", icon: ShoppingCart },
  { name: "Users", href: "/admin/users", icon: Users },
]

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [formData, setFormData] = useState<SignInFormData>({
    email: "",
    password: "",
    rememberMe: false,
  })
  const [errors, setErrors] = useState<FormErrors>({})
  const [isLoading, setIsLoading] = useState(false)
  const pathname = usePathname()
  const router = useRouter()
  const { toasts, addToast, removeToast } = useToast()
  const { isLoggedIn, admin, loading, logout, refreshAuth } = useAdminData()

  // Check for existing auth token on mount
  useEffect(() => {
    const checkExistingAuth = async () => {
      // Check if user is already authenticated
      const token = localStorage.getItem('auth_token') || useCrypto.getToken()
      
      if (token && !isLoggedIn && !loading) {
        console.log('Found existing token, refreshing auth...')
        await refreshAuth()
      }
    }
    
    checkExistingAuth()
  }, [])

  const handleInputChange = (
    field: keyof SignInFormData,
    value: string | boolean
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const validationErrors = validateSignInForm(formData)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setIsLoading(true)

    try {
      const { rememberMe, ...submitData } = formData
      console.log('Attempting admin login...')
      
      const response = await fetch(process.env.NEXT_PUBLIC_API_BASE_URL + "/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(submitData),
      })
      
      const result = await response.json()
      console.log('Login response:', result)
      
      const { data, success } = result
      
      if (response.ok && success) {
        // Check if user is admin
        if (data?.user?.role !== 'admin') {
          addToast({
            type: "error",
            title: "Access Denied",
            description: "You don't have admin privileges.",
          })
          setIsLoading(false)
          return
        }

        // Store user data and token
        useCrypto.storeUserData(data)
        
        // Also store in auth_token for consistency
        if (data?.token) {
          localStorage.setItem('auth_token', data.token)
        }
        
        // Show success message
        addToast({
          type: "success",
          title: `Welcome back, ${data?.user?.firstName}!`,
          description: "Redirecting to dashboard...",
        })
        
        // Clear form
        setFormData({
          email: "",
          password: "",
          rememberMe: false,
        })
        
        // Immediate refresh and redirect
        await refreshAuth()
        
        // Force immediate navigation without delay
        router.push('/admin')
        router.refresh()
        
        console.log('Login successful, redirecting...')
      } else {
        addToast({
          type: "error",
          title: "Admin sign in failed",
          description: data?.error || result?.message || "Invalid admin credentials",
        })
      }
    } catch (error) {
      console.error('Login error:', error)
      addToast({
        type: "error",
        title: "Sign in failed",
        description: "Network error. Please try again.",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleSignOut = () => {
    console.log('Signing out...')
    logout()
    
    // Clear all auth tokens
    localStorage.removeItem('auth_token')
    
    addToast({
      type: "success",
      title: "Signed out",
      description: "You have been signed out successfully.",
    })
    
    // Redirect to home or login
    router.push('/')
  }

  // Show loading state while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 animate-pulse">Verifying credentials...</p>
        </div>
      </div>
    )
  }

  // Show login modal if not logged in
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <Card className="bg-white border-0 shadow-xl">
            <CardHeader className="space-y-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                    <span className="text-white font-bold text-sm">QM</span>
                  </div>
                  <div>
                    <CardTitle className="text-lg">Admin Portal</CardTitle>
                    <CardDescription>Secure access required</CardDescription>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Admin Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="admin@quickmarket.com"
                    value={formData.email}
                    onChange={(e) => handleInputChange("email", e.target.value)}
                    className={errors.email ? "border-destructive" : ""}
                    aria-describedby={errors.email ? "email-error" : undefined}
                    disabled={isLoading}
                    autoComplete="email"
                  />
                  {errors.email && (
                    <p id="email-error" className="text-sm text-destructive">
                      {errors.email}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <PasswordInput
                    id="password"
                    value={formData.password}
                    onChange={(e) => handleInputChange("password", e.target.value)}
                    className={errors.password ? "border-destructive" : ""}
                    aria-describedby={errors.password ? "password-error" : undefined}
                    disabled={isLoading}
                  />
                  {errors.password && (
                    <p id="password-error" className="text-sm text-destructive">
                      {errors.password}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="rememberMe"
                      checked={formData.rememberMe}
                      onCheckedChange={(checked) =>
                        handleInputChange("rememberMe", checked as boolean)
                      }
                      disabled={isLoading}
                    />
                    <Label htmlFor="rememberMe" className="text-sm">
                      Remember me
                    </Label>
                  </div>
                </div>

                <Button 
                  type="submit"   
                  className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-semibold py-2.5"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <div className="flex items-center justify-center">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      <span className="animate-pulse">Signing in...</span>
                    </div>
                  ) : (
                    "Sign in as Admin"
                  )}
                </Button>
              </form>

              <div className="mt-4 text-center">
                <p className="text-sm text-gray-600">
                  Return to{" "}
                  <Link href="/" className="text-primary hover:underline font-medium">
                    main site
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

  // Show admin layout when logged in
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="flex h-screen">
        {/* Mobile sidebar overlay */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-40 bg-black bg-opacity-50 lg:hidden" onClick={() => setSidebarOpen(false)} />
        )}

        {/* Sidebar */}
        <div
          className={`
            fixed inset-y-0 left-0 z-40 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0
            ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
          `}
        >
          <div className="flex flex-col h-full">
            {/* Logo */}
            <div className="flex items-center justify-between h-16 px-6 border-b border-gray-200">
              <Link href="/admin" className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-sm">QM</span>
                </div>
                <div>
                  <h1 className="text-lg font-bold text-gray-900">Quick Market</h1>
                  {admin && (<p className="text-xs text-gray-500">{admin.firstName} {admin.lastName}</p>)}
                </div>
              </Link>
              <Button variant="ghost" size="sm" className="lg:hidden" onClick={() => setSidebarOpen(false)}>
                <X className="h-5 w-5" />
              </Button>
            </div>

            {/* Navigation */}
            <nav className="flex-1 px-4 py-6 space-y-2">
              {navigation.map((item) => {
                const isActive = pathname === item.href
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`
                      flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors
                      ${isActive ? "bg-primary text-white" : "text-gray-700 hover:bg-gray-100"}
                    `}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <item.icon className="h-5 w-5" />
                    <span>{item.name}</span>
                  </Link>
                )
              })}
            </nav>

            {/* Admin user info */}
            <div className="p-4 border-t border-gray-200">
              <div 
                className="text-red-400 cursor-pointer flex items-center hover:text-red-500 transition-colors"
                onClick={handleSignOut}
              >
                <LogOut className="mr-2 h-4 w-4" />
                Sign Out
              </div>
            </div>
          </div>
        </div>

        {/* Main content area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Top bar */}
          <div className="sticky top-0 z-30 bg-white border-b border-gray-200 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <Button variant="ghost" size="sm" className="lg:hidden" onClick={() => setSidebarOpen(true)}>
                <Menu className="h-5 w-5" />
              </Button>

              <div className="flex items-center space-x-4 ml-auto">
                <Button variant="ghost" size="sm" className="relative">
                  <Bell className="h-5 w-5" />
                  <Badge
                    variant="default"
                    className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs"
                  >
                    3
                  </Badge>
                </Button>
              </div>
            </div>
          </div>

          {/* Page content - scrollable area */}
          <div className="flex-1 overflow-auto">
            <main className="p-4 sm:p-6 lg:p-8">{children}</main>
          </div>
        </div>
      </div>

      <ToastContainer toasts={toasts} onClose={removeToast} />
    </div>
  )
}