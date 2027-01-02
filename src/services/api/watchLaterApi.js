import { apiClient } from './client.js'
import { API_CONFIG, joinUrl } from './config.js'

export const watchLaterApi = {
  async addVideo(media) {
    const videoId = String(media?.id ?? '').trim()
    if (!videoId) throw new Error('動画IDを取得できませんでした')

    const response = await apiClient.post(
      joinUrl(API_CONFIG.videoBase, 'api/watch-later'),
      {
        videoId,
        title: media.filetitle || media.title || videoId,
        channelName: media.channelName || media.channel_name || media.channelTitle || media.channel_title || '',
        thumbnailUrl: media.thumbnail || media.thumbnail_url || '',
        videoUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`,
      },
    )

    return response.data?.data
  },
}
