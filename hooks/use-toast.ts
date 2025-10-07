"use client"

import { useState, useCallback } from "react"
import type { ToastProps } from "@/components/ui/toast"

export function useToast() {
  const [toasts, setToasts] = useState<ToastProps[]>([])

  const addToast = useCallback((toast: Omit<ToastProps, "id" | "onClose">) => {
    const id = Math.random().toString(36).substr(2, 9)
    setToasts((prev) => [...prev, { ...toast, id, onClose: () => removeToast(id) }])
  }, [])

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id))
  }, [])

  // Add a toast function for convenience
  const toast = useCallback((props: Omit<ToastProps, "id" | "onClose">) => {
    addToast(props)
  }, [addToast])

  return {
    toasts,
    addToast,
    removeToast,
    toast, // Return the toast function
  }
}