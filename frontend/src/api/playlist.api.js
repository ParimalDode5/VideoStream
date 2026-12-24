import { apiClient } from "@/lib/axios"

/**
 * Create a new playlist.
 * Backend: POST /api/v1/playlists with { name, description }
 */
export async function createPlaylist({ name, description }) {
  const { data } = await apiClient.post("/playlists", { name, description })
  return data.data
}

/**
 * Get all playlists owned by a user.
 * Backend: GET /api/v1/playlists/user/:userId -> { _id, playlists: [...] }
 */
export async function getUserPlaylists(userId) {
  const { data } = await apiClient.get(`/playlists/user/${userId}`)
  return data.data?.playlists || []
}

/**
 * Get a single playlist by ID.
 * Backend: GET /api/v1/playlists/:playlistId
 */
export async function getPlaylistById(playlistId) {
  const { data } = await apiClient.get(`/playlists/${playlistId}`)
  return data.data
}

/**
 * Update playlist name and/or description.
 * Backend: PATCH /api/v1/playlists/:playlistId
 */
export async function updatePlaylist({ playlistId, name, description }) {
  const { data } = await apiClient.patch(`/playlists/${playlistId}`, { name, description })
  return data.data
}

/**
 * Delete a playlist.
 * Backend: DELETE /api/v1/playlists/:playlistId
 */
export async function deletePlaylist(playlistId) {
  const { data } = await apiClient.delete(`/playlists/${playlistId}`)
  return data.data
}

/**
 * Add a video to a playlist.
 * Backend: PATCH /api/v1/playlists/add/:playlistId/:videoId
 */
export async function addVideoToPlaylist({ playlistId, videoId }) {
  const { data } = await apiClient.patch(`/playlists/add/${playlistId}/${videoId}`)
  return data.data
}

/**
 * Remove a video from a playlist.
 * Backend: PATCH /api/v1/playlists/remove/:playlistId/:videoId
 */
export async function removeVideoFromPlaylist({ playlistId, videoId }) {
  const { data } = await apiClient.patch(`/playlists/remove/${playlistId}/${videoId}`)
  return data.data
}
