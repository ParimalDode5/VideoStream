import { apiClient } from "@/lib/axios"

/**
 * Fetch comments for a video with pagination metadata.
 * Backend: GET /api/v1/comments/:videoId?page=1&limit=10
 * Returns { comments: [...], pagination: { page, limit, totalRecords, totalPages, hasNextPage, hasPrevPage } }
 */
export async function getVideoComments(videoId, { page = 1, limit = 10 } = {}) {
  const { data } = await apiClient.get(`/comments/${videoId}`, {
    params: { page, limit },
  })
  const payload = data.data

  if (Array.isArray(payload)) {
    return {
      comments: payload,
      pagination: {
        page,
        limit,
        totalRecords: payload.length,
        totalPages: payload.length > 0 ? page : 0,
        hasNextPage: payload.length === limit,
        hasPrevPage: page > 1,
      },
    }
  }

  return {
    comments: payload?.comments || [],
    pagination: payload?.pagination || {
      page,
      limit,
      totalRecords: 0,
      totalPages: 0,
      hasNextPage: false,
      hasPrevPage: page > 1,
    },
  }
}

/**
 * Add a comment to a video.
 * Backend: POST /api/v1/comments/:videoId with { comment }
 */
export async function addComment({ videoId, comment }) {
  const { data } = await apiClient.post(`/comments/${videoId}`, { comment })
  return data.data
}

/**
 * Update an existing comment.
 * Backend: PATCH /api/v1/comments/comment/:commentId with { newComment }
 */
export async function updateComment({ commentId, newComment }) {
  const { data } = await apiClient.patch(`/comments/comment/${commentId}`, { newComment })
  return data.data
}

/**
 * Delete a comment.
 * Backend: DELETE /api/v1/comments/comment/:commentId
 */
export async function deleteComment(commentId) {
  const { data } = await apiClient.delete(`/comments/comment/${commentId}`)
  return data.data
}
