import { apiClient } from './client.js'
import { API_CONFIG, joinUrl } from './config.js'
import { normalizeMedia } from '../../domain/media.js'
import { MEDIA_TYPES } from '../../domain/mediaTypes.js'

const extractData = (data) => data?.data || []

export const mediaApi = {
  async search(query, type = 'default') {
    const response = await apiClient.get(
      joinUrl(API_CONFIG.videoBase, 'api/media/search'),
      { params: { q: query, type } },
    )
    return extractData(response.data).map((item) =>
      normalizeMedia(item, item?.type || MEDIA_TYPES.VIDEO),
    )
  },

  async getVideos() {
    const response = await apiClient.get(
      joinUrl(API_CONFIG.videoBase, API_CONFIG.allVideoData),
    )
    return extractData(response.data).map((item) =>
      normalizeMedia(item, MEDIA_TYPES.VIDEO),
    )
  },

  async getAudios() {
    const response = await apiClient.get(
      joinUrl(API_CONFIG.audioBase, API_CONFIG.allAudioData),
    )
    return extractData(response.data).map((item) =>
      normalizeMedia(item, MEDIA_TYPES.AUDIO),
    )
  },

  async getVideoInfo(id) {
    const response = await apiClient.get(
      joinUrl(
        API_CONFIG.videoBase,
        `${API_CONFIG.allVideoData}/${encodeURIComponent(id)}/info`,
      ),
    )
    return normalizeMedia(response.data.data, MEDIA_TYPES.VIDEO)
  },

  async getAudioInfo(id) {
    const response = await apiClient.get(
      joinUrl(
        API_CONFIG.audioBase,
        `${API_CONFIG.allAudioData}/${encodeURIComponent(id)}/info`,
      ),
    )
    return normalizeMedia(response.data.data, MEDIA_TYPES.AUDIO)
  },

  ,
  async getPlaylists() {
    const response = await apiClient.get(joinUrl(API_CONFIG.videoBase, 'api/media/playlists'))
    return extractData(response.data)
  },
  async getPlaylist(id) {
    const response = await apiClient.get(joinUrl(API_CONFIG.videoBase, `api/media/playlists/${id}`))
    return response.data.data
  },
  async createPlaylist(name) {
    const response = await apiClient.post(joinUrl(API_CONFIG.videoBase, 'api/media/playlists'), { name })
    return response.data.data
  },
  async renamePlaylist(id, name) {
    const response = await apiClient.patch(joinUrl(API_CONFIG.videoBase, `api/media/playlists/${id}`), { name })
    return response.data.data
  },
  async deletePlaylist(id) {
    await apiClient.delete(joinUrl(API_CONFIG.videoBase, `api/media/playlists/${id}`))
  },
  async addPlaylistItem(id, media) {
    const response = await apiClient.post(joinUrl(API_CONFIG.videoBase, `api/media/playlists/${id}/items`), { media_id: media.id, media_type: media.type })
    return response.data.data
  },
  async removePlaylistItem(id, itemId) {
    const response = await apiClient.delete(joinUrl(API_CONFIG.videoBase, `api/media/playlists/${id}/items/${itemId}`))
    return response.data.data
  },
  async reorderPlaylistItems(id, itemIds) {
    const response = await apiClient.put(joinUrl(API_CONFIG.videoBase, `api/media/playlists/${id}/items`), { item_ids: itemIds })
    return response.data.data
  },
}
