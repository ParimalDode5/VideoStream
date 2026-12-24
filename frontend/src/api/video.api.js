import { apiClient } from "@/lib/axios"

/**
 * Fetch published videos with pagination metadata.
 * Backend: GET /api/v1/videos -> { videos, pagination }
 */
export async function getPaginatedVideos(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== "")
  )
  const { data } = await apiClient.get("/videos", { params: cleanParams })
  const payload = data.data

  if (Array.isArray(payload)) {
    return {
      videos: payload,
      pagination: {
        page: 1,
        limit: payload.length || 12,
        totalRecords: payload.length,
        totalPages: payload.length > 0 ? 1 : 0,
        hasNextPage: false,
        hasPrevPage: false,
      },
    }
  }

  return {
    videos: payload?.videos || [],
    pagination: payload?.pagination || {
      page: 1,
      limit: 12,
      totalRecords: 0,
      totalPages: 0,
      hasNextPage: false,
      hasPrevPage: false,
    },
  }
}

/**
 * Fetch published videos array (convenience wrapper for non-paginated consumers).
 */
export async function getAllVideos(params = {}) {
  const { videos } = await getPaginatedVideos(params)
  return videos
}

/**
 * Fetch single video by ID.
 * Backend: GET /api/v1/videos/:videoId
 */
export async function getVideoById(videoId) {
  const { data } = await apiClient.get(`/videos/${videoId}`)
  return data.data
}

/**
 * Fetch channel profile (subscribersCount, isSubscribed, etc.) by username.
 * Backend: GET /api/v1/users/c/:username
 */
export async function getChannelProfile(username) {
  const { data } = await apiClient.get(`/users/c/${encodeURIComponent(username)}`)
  return data.data
}

/**
 * Publish a new video (multipart/form-data: title, description, video, thumbnail).
 * Backend: POST /api/v1/videos/publish-video
 */
export async function publishVideo(formData, onUploadProgress) {
  const { data } = await apiClient.post("/videos/publish-video", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
    onUploadProgress,
  })
  return data.data
}

/**
 * Update an existing video's title, description, and/or thumbnail.
 * Backend: PATCH /api/v1/videos/:videoId
 */
export async function updateVideo({ videoId, formData }) {
  const { data } = await apiClient.patch(`/videos/${videoId}`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  })
  return data.data
}

/**
 * Delete a video.
 * Backend: DELETE /api/v1/videos/:videoId
 */
export async function deleteVideo(videoId) {
  const { data } = await apiClient.delete(`/videos/${videoId}`)
  return data.data
}

/**
 * Toggle publish status (isPublished) of a video.
 * Backend: PATCH /api/v1/videos/:videoId/toggle-publish
 */
export async function togglePublishStatus(videoId) {
  const { data } = await apiClient.patch(`/videos/${videoId}/toggle-publish`)
  return data.data
}

/**
 * Register a playback view for a video and update watch history.
 * Backend: POST /api/v1/videos/:videoId/view -> { views: number }
 */
export async function registerVideoView(videoId) {
  const { data } = await apiClient.post(`/videos/${videoId}/view`)
  return data.data
}
