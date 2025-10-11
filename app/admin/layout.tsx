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

import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Menu,
  X,
  Users,
  LogOut,
  Bell,
  UserPlus,
  Shield,
} from "lucide-react"
import { useAdminData } from "@/hooks/use-admin"
import { PasswordInput } from "@/components/password-toggle"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

const navigation = [
  { name: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { name: "Products", href: "/admin/products", icon: Package },
  { name: "Orders", href: "/admin/orders", icon: ShoppingCart },
  { name: "Users", href: "/admin/users", icon: Users },
   { name: "Discount", href: "/admin/discount", icon: Package },
]

// Registration form data type
interface RegisterFormData {
  email: string
  password: string
  firstName: string
  lastName: string
  confirmPassword: string
  secretKey: string
}

// Registration form errors type
interface RegisterFormErrors {
  email?: string
  password?: string
  firstName?: string
  lastName?: string
  confirmPassword?: string
  secretKey?: string
  general?: string
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [activeTab, setActiveTab] = useState("signin")
  const [formData, setFormData] = useState<SignInFormData>({
    email: "",
    password: "",
    rememberMe: false,
  })
  const [registerFormData, setRegisterFormData] = useState<RegisterFormData>({
    email: "",
    password: "",
    firstName: "",
    lastName: "",
    confirmPassword: "",
    secretKey: "",
  })
  const [errors, setErrors] = useState<FormErrors>({})
  const [registerErrors, setRegisterErrors] = useState<RegisterFormErrors>({})
  const [isLoading, setIsLoading] = useState(false)
  const [isRegisterLoading, setIsRegisterLoading] = useState(false)
  const [redirecting, setRedirecting] = useState(false)
  const pathname = usePathname()
  const router = useRouter()
  const { toasts, addToast, removeToast } = useToast()
  const { isLoggedIn, admin, loading, logout, refreshAuth } = useAdminData()

  // Check for existing auth token on mount
  useEffect(() => {
    const checkExistingAuth = async () => {
      try {
        console.log('Checking existing auth...')
        
        // Check if we have any stored token
        const token = localStorage.getItem('auth_token')
        
        if (token && !isLoggedIn && !loading) {
          console.log('Found existing token, refreshing auth...')
          await refreshAuth()
        }
      } catch (error) {
        console.error('Error checking existing auth:', error)
        // Clear any invalid tokens
        localStorage.removeItem('auth_token')
        localStorage.removeItem('user_data')
      }
    }
    
    checkExistingAuth()
  }, [isLoggedIn, loading, refreshAuth])

  // Redirect to admin dashboard when logged in
 // Replace the current redirect logic with this:
useEffect(() => {
  if (isLoggedIn && (pathname === '/admin' || pathname.includes('/admin'))) {
    console.log('User is logged in and accessing admin area');
    // No need to redirect, we're already in the right place
  }
}, [isLoggedIn, pathname]);

// Remove the redirecting state and simplify the loading logic
if (loading) {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-gray-600">Loading admin portal...</p>
      </div>
    </div>
  );
}
  // Simple token storage function
  const storeAuthData = (data: any) => {
    try {
      console.log('Storing auth data:', data)
      
      if (!data || !data.token) {
        console.error('No token found in response data')
        return false
      }

      // Store token in localStorage
      localStorage.setItem('auth_token', data.token)
      
      // Store user info if available
      if (data.user) {
        localStorage.setItem('user_data', JSON.stringify(data.user))
      }
      
      console.log('Auth data stored successfully')
      return true
    } catch (error) {
      console.error('Error storing auth data:', error)
      return false
    }
  }

  const handleInputChange = (
    field: keyof SignInFormData,
    value: string | boolean
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }))
    }
  }

  const handleRegisterInputChange = (
    field: keyof RegisterFormData,
    value: string
  ) => {
    setRegisterFormData((prev) => ({ ...prev, [field]: value }))
    if (registerErrors[field]) {
      setRegisterErrors((prev) => ({ ...prev, [field]: "" }))
    }
  }

  // Validation for registration form
  const validateRegisterForm = (data: RegisterFormData): RegisterFormErrors => {
    const errors: RegisterFormErrors = {}

    if (!data.email) {
      errors.email = "Email is required"
    } else if (!/\S+@\S+\.\S+/.test(data.email)) {
      errors.email = "Email is invalid"
    }

    if (!data.password) {
      errors.password = "Password is required"
    } else if (data.password.length < 6) {
      errors.password = "Password must be at least 6 characters"
    }

    if (!data.confirmPassword) {
      errors.confirmPassword = "Please confirm your password"
    } else if (data.password !== data.confirmPassword) {
      errors.confirmPassword = "Passwords do not match"
    }

    if (!data.firstName) {
      errors.firstName = "First name is required"
    }

    if (!data.lastName) {
      errors.lastName = "Last name is required"
    }

    if (!data.secretKey) {
      errors.secretKey = "Admin secret key is required"
    }

    return errors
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
      
      // Check if response is JSON
      const contentType = response.headers.get("content-type")
      if (!contentType || !contentType.includes("application/json")) {
        throw new Error("Server returned non-JSON response")
      }
      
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
        const storageSuccess = storeAuthData(data)
        
        if (!storageSuccess) {
          addToast({
            type: "error",
            title: "Storage Error",
            description: "Failed to store authentication data.",
          })
          setIsLoading(false)
          return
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
        
        // Set redirecting state
        setRedirecting(true)
        
        // Refresh auth state
        await refreshAuth()
        
        // Force immediate navigation to admin dashboard
        console.log('Redirecting to admin dashboard...')
        router.push('/admin')
        router.refresh()
        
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
        description: error instanceof Error ? error.message : "Network error. Please try again.",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const validationErrors = validateRegisterForm(registerFormData)
    if (Object.keys(validationErrors).length > 0) {
      setRegisterErrors(validationErrors)
      return
    }

    setIsRegisterLoading(true)

    try {
      console.log('Attempting admin registration...')
      
      // Prepare payload according to your backend structure
      const payload = {
        email: registerFormData.email,
        password: registerFormData.password,
        firstName: registerFormData.firstName,
        lastName: registerFormData.lastName,
        secretKey: registerFormData.secretKey // Include the secret key
      }

      console.log('Registration payload:', { ...payload, secretKey: '***' }) // Hide secret key in logs

      const response = await fetch(process.env.NEXT_PUBLIC_API_BASE_URL + "/admin/users/admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      
      // Check if response is JSON
      const contentType = response.headers.get("content-type")
      if (!contentType || !contentType.includes("application/json")) {
        const textResponse = await response.text()
        console.error('Non-JSON response:', textResponse.substring(0, 200))
        throw new Error("Server returned non-JSON response")
      }
      
      const result = await response.json()
      console.log('Registration response:', result)
      
      const { data, success, message } = result
      
      if (response.ok && success) {
        // Show success message
        addToast({
          type: "success",
          title: "Admin account created!",
          description: `${data?.admin?.first_name || registerFormData.firstName} has been registered successfully. You can now sign in.`,
        })
        
        // Clear form
        setRegisterFormData({
          email: "",
          password: "",
          firstName: "",
          lastName: "",
          confirmPassword: "",
          secretKey: "",
        })
        
        // Switch to sign in tab
        setActiveTab("signin")
        
        // Pre-fill the email in sign in form
        setFormData(prev => ({
          ...prev,
          email: registerFormData.email
        }))
        
      } else {
        addToast({
          type: "error",
          title: "Registration failed",
          description: result?.message || data?.error || "Failed to create admin account",
        })
      }
    } catch (error) {
      console.error('Registration error:', error)
      addToast({
        type: "error",
        title: "Registration failed",
        description: error instanceof Error ? error.message : "Network error. Please try again.",
      })
    } finally {
      setIsRegisterLoading(false)
    }
  }

  const handleSignOut = () => {
    console.log('Signing out...')
    
    // Clear all localStorage tokens
    localStorage.removeItem('auth_token')
    localStorage.removeItem('user_data')
    
    // Call logout from useAdminData
    logout()
    
    addToast({
      type: "success",
      title: "Signed out",
      description: "You have been signed out successfully.",
    })
    
    // Redirect to home or login
    router.push('/')
    router.refresh()
  }

  // Show loading state while checking authentication or redirecting
  if (loading || redirecting) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 animate-pulse">
            {redirecting ? "Redirecting to dashboard..." : "Verifying credentials..."}
          </p>
        </div>
      </div>
    )
  }

  // Show login/register modal if not logged in
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <Card className="bg-white border-0 shadow-xl">
            <CardHeader className="space-y-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                    <Shield className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">Admin Portal</CardTitle>
                    <CardDescription>Restricted Access - Authorized Personnel Only</CardDescription>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-6">
                  <TabsTrigger value="signin">Sign In</TabsTrigger>
                  <TabsTrigger value="register">Register Admin</TabsTrigger>
                </TabsList>
                
                {/* Sign In Tab */}
                <TabsContent value="signin">
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="email">Admin Email</Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="admin@kittchens.com"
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
                </TabsContent>

                {/* Register Admin Tab */}
                <TabsContent value="register">
                  <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <div className="flex items-start space-x-2">
                      <Shield className="h-4 w-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                      <p className="text-sm text-yellow-800">
                        <strong>Restricted Access:</strong> Only authorized emails can create admin accounts. Contact system administrator for access.
                      </p>
                    </div>
                  </div>

                  <form onSubmit={handleRegisterSubmit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="firstName">First Name</Label>
                        <Input
                          id="firstName"
                          type="text"
                          placeholder="Nelson"
                          value={registerFormData.firstName}
                          onChange={(e) => handleRegisterInputChange("firstName", e.target.value)}
                          className={registerErrors.firstName ? "border-destructive" : ""}
                          disabled={isRegisterLoading}
                        />
                        {registerErrors.firstName && (
                          <p className="text-sm text-destructive">
                            {registerErrors.firstName}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="lastName">Last Name</Label>
                        <Input
                          id="lastName"
                          type="text"
                          placeholder="Obi"
                          value={registerFormData.lastName}
                          onChange={(e) => handleRegisterInputChange("lastName", e.target.value)}
                          className={registerErrors.lastName ? "border-destructive" : ""}
                          disabled={isRegisterLoading}
                        />
                        {registerErrors.lastName && (
                          <p className="text-sm text-destructive">
                            {registerErrors.lastName}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="registerEmail">Admin Email *</Label>
                      <Input
                        id="registerEmail"
                        type="email"
                        placeholder="admin@kittchens.com"
                        value={registerFormData.email}
                        onChange={(e) => handleRegisterInputChange("email", e.target.value)}
                        className={registerErrors.email ? "border-destructive" : ""}
                        disabled={isRegisterLoading}
                      />
                      {registerErrors.email && (
                        <p className="text-sm text-destructive">
                          {registerErrors.email}
                        </p>
                      )}
                      <p className="text-xs text-gray-500">
                        Only authorized emails: admin@kittchens.com, superadmin@kittchens.com, manager@kittchens.com
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="registerPassword">Password</Label>
                      <PasswordInput
                        id="registerPassword"
                        value={registerFormData.password}
                        onChange={(e) => handleRegisterInputChange("password", e.target.value)}
                        className={registerErrors.password ? "border-destructive" : ""}
                        disabled={isRegisterLoading}
                      />
                      {registerErrors.password && (
                        <p className="text-sm text-destructive">
                          {registerErrors.password}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="confirmPassword">Confirm Password</Label>
                      <PasswordInput
                        id="confirmPassword"
                        value={registerFormData.confirmPassword}
                        onChange={(e) => handleRegisterInputChange("confirmPassword", e.target.value)}
                        className={registerErrors.confirmPassword ? "border-destructive" : ""}
                        disabled={isRegisterLoading}
                      />
                      {registerErrors.confirmPassword && (
                        <p className="text-sm text-destructive">
                          {registerErrors.confirmPassword}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="secretKey">Admin Secret Key *</Label>
                      <PasswordInput
                        id="secretKey"
                        value={registerFormData.secretKey}
                        onChange={(e) => handleRegisterInputChange("secretKey", e.target.value)}
                        className={registerErrors.secretKey ? "border-destructive" : ""}
                        disabled={isRegisterLoading}
                        placeholder="Enter admin registration key"
                      />
                      {registerErrors.secretKey && (
                        <p className="text-sm text-destructive">
                          {registerErrors.secretKey}
                        </p>
                      )}
                      <p className="text-xs text-gray-500">
                        Required for admin account creation. Contact system administrator.
                      </p>
                    </div>

                    <Button 
                      type="submit"   
                      className="w-full bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 text-white font-semibold py-2.5"
                      disabled={isRegisterLoading}
                    >
                      {isRegisterLoading ? (
                        <div className="flex items-center justify-center">
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                          <span className="animate-pulse">Creating account...</span>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center">
                          <UserPlus className="w-4 h-4 mr-2" />
                          Register Admin Account
                        </div>
                      )}
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>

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
                  <Shield className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-gray-900">Kittchens</h1>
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