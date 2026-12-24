import { apiClient } from "@/lib/axios"

/**
 * Fetch creator channel stats (TotalVideos, TotalViews, TotalSubscribers, TotalLikes).
 * Backend: GET /api/v1/dashboard/stats
 */
export async function getChannelStats() {
  const { data } = await apiClient.get("/dashboard/stats")
  return data.data?.[0] || {
    TotalVideos: 0,
    TotalViews: 0,
    TotalSubscribers: 0,
    TotalLikes: 0,
  }
}

/**
 * Fetch all videos (published & unpublished) uploaded by the current creator.
 * Backend: GET /api/v1/dashboard/videos
 */
export async function getChannelVideos() {
  const { data } = await apiClient.get("/dashboard/videos")
  return data.data?.videos || []
}
