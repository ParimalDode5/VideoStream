import { apiClient } from "@/lib/axios"

/**
 * Toggle like on a video.
 * Backend: POST /api/v1/likes/toggle/video/:videoId -> { isLiked: boolean }
 */
export async function toggleVideoLike(videoId) {
  const { data } = await apiClient.post(`/likes/toggle/video/${videoId}`)
  return data.data
}

/**
 * Toggle like on a comment.
 * Backend: POST /api/v1/likes/toggle/comment/:commentId -> { isLiked: boolean }
 */
export async function toggleCommentLike(commentId) {
  const { data } = await apiClient.post(`/likes/toggle/comment/${commentId}`)
  return data.data
}

/**
 * Toggle like on a tweet.
 * Backend: POST /api/v1/likes/toggle/tweet/:tweetId -> { isLiked: boolean }
 */
export async function toggleTweetLike(tweetId) {
  const { data } = await apiClient.post(`/likes/toggle/tweet/${tweetId}`)
  return data.data
}

/**
 * Fetch all videos liked by the current user.
 * Backend: GET /api/v1/likes/videos -> [{ videosDetails: {...} }]
 */
export async function getLikedVideos() {
  const { data } = await apiClient.get("/likes/videos")
  return data.data || []
}
