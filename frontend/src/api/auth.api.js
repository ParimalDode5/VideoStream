import { apiClient } from "@/lib/axios"

/**
 * Register a new user with multipart/form-data.
 * Required fields: fullName, email, username, password, avatar (File).
 * Optional field: coverImage (File).
 */
export async function registerUser(formData) {
  const { data } = await apiClient.post("/users/register", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  })
  return data
}

/**
 * Login with email or username and password.
 * Backend sets HTTP-only accessToken and refreshToken cookies.
 */
export async function loginUser({ identifier, password }) {
  const trimmed = identifier.trim()
  const payload = trimmed.includes("@")
    ? { email: trimmed.toLowerCase(), password }
    : { username: trimmed.toLowerCase(), password }

  const { data } = await apiClient.post("/users/login", payload)
  return data
}

/**
 * Logout current user and clear HTTP-only cookies.
 */
export async function logoutUser() {
  const { data } = await apiClient.post("/users/logout")
  return data
}

/**
 * Fetch the currently authenticated user via HTTP-only cookie.
 */
export async function getCurrentUser() {
  const { data } = await apiClient.get("/users/current-user")
  return data.data
}

/**
 * Check backend health status.
 */
export async function checkHealth() {
  const { data } = await apiClient.get("/health-check")
  return data
}

/**
 * Update current user's avatar image.
 * Backend: PATCH /api/v1/users/avatar
 */
export async function updateUserAvatar(formData) {
  const { data } = await apiClient.patch("/users/avatar", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  })
  return data.data
}

/**
 * Update current user's cover image.
 * Backend: PATCH /api/v1/users/cover-image
 */
export async function updateUserCoverImage(formData) {
  const { data } = await apiClient.patch("/users/cover-image", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  })
  return data.data
}

/**
 * Fetch current user's watch history.
 * Backend: GET /api/v1/users/history
 */
export async function getWatchHistory() {
  const { data } = await apiClient.get("/users/history")
  return data.data || []
}
