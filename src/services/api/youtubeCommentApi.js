import { apiClient } from './client.js'
import { API_CONFIG, joinUrl } from './config.js'

const youtubeCommentsUrl = (path = '') =>
  joinUrl(API_CONFIG.videoBase, `api/youtube/videos${path}`)

export const youtubeCommentApi = {
  async list(videoId, { order = 'relevance', pageToken, forceRefresh = false } = {}) {
    const params = new URLSearchParams({ order })
    if (pageToken) params.set('page_token', pageToken)
    if (forceRefresh) params.set('force_refresh', 'true')
    const response = await apiClient.get(
      youtubeCommentsUrl(`/${encodeURIComponent(videoId)}/comments?${params.toString()}`),
    )
    return response.data?.data || {}
  },

  async replies(commentId) {
    const response = await apiClient.get(
      joinUrl(API_CONFIG.videoBase, `api/youtube/comments/${encodeURIComponent(commentId)}/replies`),
    )
    return response.data?.data || { items: [] }
  },
}
