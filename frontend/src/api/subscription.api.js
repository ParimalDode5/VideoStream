import { apiClient } from "@/lib/axios"

/**
 * Toggle subscription to a channel.
 * Backend: POST /api/v1/subscriptions/channel/:channelId
 */
export async function toggleSubscription(channelId) {
  const { data } = await apiClient.post(`/subscriptions/channel/${channelId}`)
  return data
}

/**
 * Get subscribers of a channel.
 * Backend: GET /api/v1/subscriptions/channel/:channelId
 */
export async function getChannelSubscribers(channelId) {
  const { data } = await apiClient.get(`/subscriptions/channel/${channelId}`)
  return data.data?.[0]?.subscribers || []
}

/**
 * Get channels a user has subscribed to.
 * Backend: GET /api/v1/subscriptions/user/:subscriberId
 */
export async function getSubscribedChannels(subscriberId) {
  const { data } = await apiClient.get(`/subscriptions/user/${subscriberId}`)
  return data.data?.[0]?.subscribedToChannel || []
}
