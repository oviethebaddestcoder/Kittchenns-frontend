"use client"

import { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ToastContainer } from "@/components/ui/toast"
import { useToast } from "@/hooks/use-toast"
import { CheckCircle2, XCircle, Loader2, Mail, RefreshCw } from "lucide-react"

type VerificationStatus = "verifying" | "success" | "error" | "resend"

export default function VerifyEmailPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [status, setStatus] = useState<VerificationStatus>("verifying")
  const [message, setMessage] = useState("")
  const [email, setEmail] = useState("")
  const [isResending, setIsResending] = useState(false)
  const { toasts, addToast, removeToast } = useToast()

  useEffect(() => {
    const token = searchParams.get("token")
    const verified = searchParams.get("verified")
    const error = searchParams.get("error")

    // Handle redirect from backend with verification status
    if (verified === "1") {
      setStatus("success")
      setMessage("Your email has been verified successfully!")
      addToast({
        type: "success",
        title: "Email Verified!",
        description: "You can now log in to your account.",
      })
      // Redirect to login after 3 seconds
      setTimeout(() => {
        router.push("/auth/login")
      }, 3000)
      return
    }

    if (verified === "0" || error) {
      setStatus("error")
      setMessage(error === "invalid_token" 
        ? "Invalid or expired verification link." 
        : "Email verification failed.")
      return
    }

    // If there's a token in URL, verify it
    if (token) {
      verifyEmail(token)
    } else {
      // No token, show resend form
      setStatus("resend")
      setMessage("Enter your email to resend verification link")
    }
  }, [searchParams, router])

  const verifyEmail = async (token: string) => {
    try {
      console.log("🔍 Verifying email with token...")

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/verify-email`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ token }),
        }
      )

      const data = await response.json()
      console.log("📥 Verification response:", data)

      if (response.ok && data.success) {
        setStatus("success")
        setMessage(data.message || "Email verified successfully!")
        addToast({
          type: "success",
          title: "Email Verified!",
          description: "Redirecting to login...",
        })

        // Redirect to login after 3 seconds
        setTimeout(() => {
          router.push("/auth/login")
        }, 3000)
      } else {
        setStatus("error")
        setMessage(data.message || "Verification failed. The link may have expired.")
      }
    } catch (error) {
      console.error("❌ Verification error:", error)
      setStatus("error")
      setMessage("An error occurred during verification. Please try again.")
    }
  }

  const handleResendVerification = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!email) {
      addToast({
        type: "error",
        title: "Email Required",
        description: "Please enter your email address.",
      })
      return
    }

    if (!/\S+@\S+\.\S+/.test(email)) {
      addToast({
        type: "error",
        title: "Invalid Email",
        description: "Please enter a valid email address.",
      })
      return
    }

    setIsResending(true)

    try {
      console.log("📤 Resending verification email to:", email)

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/resend-verification`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email: email.toLowerCase().trim() }),
        }
      )

      const data = await response.json()
      console.log("📥 Resend response:", data)

      if (response.ok && data.success) {
        addToast({
          type: "success",
          title: "Email Sent!",
          description: data.message || "Verification email sent. Please check your inbox.",
        })
        setEmail("")
      } else {
        addToast({
          type: "error",
          title: "Failed to Send",
          description: data.message || "Could not send verification email. Please try again.",
        })
      }
    } catch (error) {
      console.error("❌ Resend error:", error)
      addToast({
        type: "error",
        title: "Network Error",
        description: "Failed to send verification email. Please try again.",
      })
    } finally {
      setIsResending(false)
    }
  }

  const renderContent = () => {
    switch (status) {
      case "verifying":
        return (
          <div className="text-center space-y-4">
            <div className="flex justify-center">
              <Loader2 className="h-16 w-16 text-primary animate-spin" />
            </div>
            <h3 className="text-xl font-semibold">Verifying your email...</h3>
            <p className="text-muted-foreground">Please wait while we verify your email address.</p>
          </div>
        )

      case "success":
        return (
          <div className="text-center space-y-4">
            <div className="flex justify-center">
              <CheckCircle2 className="h-16 w-16 text-green-500" />
            </div>
            <h3 className="text-xl font-semibold text-green-600">Email Verified!</h3>
            <p className="text-muted-foreground">{message}</p>
            <p className="text-sm text-muted-foreground">Redirecting to login page...</p>
            <Button onClick={() => router.push("/auth/login")} className="w-full">
              Go to Login
            </Button>
          </div>
        )

      case "error":
        return (
          <div className="text-center space-y-4">
            <div className="flex justify-center">
              <XCircle className="h-16 w-16 text-destructive" />
            </div>
            <h3 className="text-xl font-semibold text-destructive">Verification Failed</h3>
            <p className="text-muted-foreground">{message}</p>
            <div className="space-y-2">
              <Button
                onClick={() => setStatus("resend")}
                variant="outline"
                className="w-full"
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Resend Verification Email
              </Button>
              <Button
                onClick={() => router.push("/auth/login")}
                variant="ghost"
                className="w-full"
              >
                Back to Login
              </Button>
            </div>
          </div>
        )

      case "resend":
        return (
          <div className="space-y-4">
            <div className="text-center space-y-2">
              <div className="flex justify-center">
                <Mail className="h-16 w-16 text-primary" />
              </div>
              <h3 className="text-xl font-semibold">Resend Verification Email</h3>
              <p className="text-muted-foreground">
                Enter your email address and we'll send you a new verification link.
              </p>
            </div>

            <form onSubmit={handleResendVerification} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isResending}
                  required
                />
              </div>

              <Button type="submit" className="w-full" disabled={isResending}>
                {isResending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Mail className="mr-2 h-4 w-4" />
                    Send Verification Email
                  </>
                )}
              </Button>
            </form>

            <div className="text-center">
              <Link
                href="/auth/login"
                className="text-sm text-primary hover:underline"
              >
                Back to Login
              </Link>
            </div>
          </div>
        )
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight text-foreground">
            Email Verification
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Quick Market Account Verification
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Verify Your Email</CardTitle>
            <CardDescription>
              Complete your account setup by verifying your email address
            </CardDescription>
          </CardHeader>
          <CardContent>{renderContent()}</CardContent>
        </Card>
      </div>

      <ToastContainer toasts={toasts} onClose={removeToast} />
    </div>
  )
}