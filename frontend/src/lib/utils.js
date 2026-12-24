import { clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

/**
 * Extract a user-friendly error message from an Axios error or generic Error.
 */
export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  if (!error) return fallback

  const responseData = error?.response?.data
  if (typeof responseData === "string") {
    // Express HTML error fallback (e.g. ApiError thrown without JSON error handler)
    const match = responseData.match(/Error:\s*([^<\n]+)/i)
    if (match?.[1]) return match[1].trim()
    return fallback
  }

  if (responseData?.message) return responseData.message
  if (error?.message) return error.message
  return fallback
}
