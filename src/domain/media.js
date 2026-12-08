import { DEFAULT_MEDIA_TYPE, normalizeMediaType } from './mediaTypes.js'

export const normalizeMedia = (item, fallbackType = DEFAULT_MEDIA_TYPE) => ({
  ...item,
  // PersonalHub's local media API returns thumbnail_url; YouTube search uses thumbnail.
  thumbnail: item?.thumbnail || item?.thumbnail_url || null,
  type: normalizeMediaType(item?.type || fallbackType),
  filetitle: item?.filetitle || item?.title || String(item?.id ?? ''),
})

export const getMediaRoute = (media, playlistId = null) => {
  const type = normalizeMediaType(media?.type)
  const id = encodeURIComponent(String(media?.id ?? ''))
  const params = new URLSearchParams({ v: id, type })
  if (playlistId !== null && playlistId !== undefined && playlistId !== '') {
    params.set('playlist', String(playlistId))
  }
  return `/watch?${params.toString()}`
}
