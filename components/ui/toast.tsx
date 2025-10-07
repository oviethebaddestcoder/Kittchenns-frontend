"use client"

import * as React from "react"
import { X } from "lucide-react"
import { cn } from "@/lib/utils"

export interface Toast {
  id: string
  title?: string
  description?: string
  type?: "default" | "info" | "success" | "error"
}

interface ToastComponentProps {
  toast: Toast
  onClose: (id: string) => void
}

export function Toast({ toast, onClose }: ToastComponentProps) {
  React.useEffect(() => {
    const timer = setTimeout(() => {
      onClose(toast.id)
    }, 5000)

    return () => clearTimeout(timer)
  }, [toast.id, onClose])

  const bgColor = {
    default: "bg-background border",
    info: "bg-blue-50 border-blue-200",
    success: "bg-green-50 border-green-200",
    error: "bg-red-50 border-red-200",
  }[toast.type || "default"]

  const textColor = {
    default: "text-foreground",
    info: "text-blue-900",
    success: "text-green-900",
    error: "text-red-900",
  }[toast.type || "default"]

  return (
    <div className={cn("pointer-events-auto w-full max-w-sm rounded-lg shadow-lg p-4", bgColor, textColor)}>
      <div className="flex items-start">
        <div className="flex-1">
          {toast.title && <p className="font-semibold mb-1">{toast.title}</p>}
          {toast.description && <p className="text-sm opacity-90">{toast.description}</p>}
        </div>
        <button onClick={() => onClose(toast.id)} className="ml-4 inline-flex text-gray-400 hover:text-gray-500">
          <X className="h-5 w-5" />
        </button>
      </div>
    </div>
  )
}

export function ToastContainer({
  toasts,
  onClose,
}: {
  toasts: Toast[]
  onClose: (id: string) => void
}) {
  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} onClose={onClose} />
      ))}
    </div>
  )
}

export type ToastActionElement = React.ReactElement
