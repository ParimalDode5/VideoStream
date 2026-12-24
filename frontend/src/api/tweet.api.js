import { apiClient } from "@/lib/axios"

/**
 * Create a new tweet.
 * Backend: POST /api/v1/tweets with { tweet }
 */
export async function createTweet(tweet) {
  const { data } = await apiClient.post("/tweets", { tweet })
  return data.data
}

/**
 * Fetch tweets by userId.
 * Backend: GET /api/v1/tweets/user/:userId -> [{ _id, tweets: [...] }]
 */
export async function getUserTweets(userId) {
  const { data } = await apiClient.get(`/tweets/user/${userId}`)
  return data.data?.[0]?.tweets || []
}

/**
 * Update an existing tweet.
 * Backend: PATCH /api/v1/tweets/tweet/:tweetId with { new_content }
 */
export async function updateTweet({ tweetId, new_content }) {
  const { data } = await apiClient.patch(`/tweets/tweet/${tweetId}`, { new_content })
  return data.data
}

/**
 * Delete a tweet.
 * Backend: DELETE /api/v1/tweets/tweet/:tweetId
 */
export async function deleteTweet(tweetId) {
  const { data } = await apiClient.delete(`/tweets/tweet/${tweetId}`)
  return data.data
}
