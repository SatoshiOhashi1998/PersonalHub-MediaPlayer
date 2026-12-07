import { apiClient } from './client.js'
import { API_CONFIG, joinUrl } from './config.js'
import { normalizeMedia } from '../../domain/media.js'
import { MEDIA_TYPES } from '../../domain/mediaTypes.js'

export const youtubeApi = {
  async getPlaylistAuthStatus() {
    const response = await apiClient.get(
      joinUrl(API_CONFIG.youtubeBase, 'api/youtube/oauth/status'),
    )
    return response.data?.data || { connected: false }
  },

  async getPlaylists() {
    const response = await apiClient.get(
      joinUrl(API_CONFIG.youtubeBase, 'api/youtube/playlists'),
    )
    return response.data?.data || []
  },

  async addVideoToPlaylist(playlistId, videoId) {
    const response = await apiClient.post(
      joinUrl(
        API_CONFIG.youtubeBase,
        `api/youtube/playlists/${encodeURIComponent(playlistId)}/videos`,
      ),
      { video_id: videoId },
    )
    return response.data
  },

  disconnectPlaylistAccount() {
    return apiClient.post(
      joinUrl(API_CONFIG.youtubeBase, 'api/youtube/oauth/disconnect'),
    )
  },

  startPlaylistAccountAuth() {
    const next = `${window.location.pathname}${window.location.search}`
    const url = joinUrl(API_CONFIG.youtubeBase, 'api/youtube/oauth/start')
    window.location.assign(`${url}?next=${encodeURIComponent(next)}`)
  },

  async search(query) {
    const response = await apiClient.get(
      joinUrl(API_CONFIG.youtubeBase, 'api/youtube/search'),
      { params: { q: query } },
    )

    return (response.data?.data || []).map((item) =>
      normalizeMedia(item, MEDIA_TYPES.YOUTUBE),
    )
  },

  async getVideoInfo(id) {
    const response = await apiClient.get(
      joinUrl(
        API_CONFIG.youtubeBase,
        `api/youtube/${encodeURIComponent(id)}/info`,
      ),
    )

    return normalizeMedia(response.data?.data, MEDIA_TYPES.YOUTUBE)
  },

  async getDownloadDirectories() {
    const response = await apiClient.get(
      joinUrl(API_CONFIG.videoBase, 'api/youtube/download'),
    )

    return response.data?.data || []
  },

  async download({
    videoId,
    saveDir,
    quality,
    startTime,
    endTime,
    downloadType,
  }) {
    const response = await apiClient.post(
      joinUrl(API_CONFIG.videoBase, 'api/youtube/download'),
      {
        video_id: videoId,
        save_dir: saveDir,
        save_quality: quality,
        start_time: startTime || null,
        end_time: endTime || null,
        download_type: downloadType,
      },
    )

    return response.data
  },
}
