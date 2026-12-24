import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { usePlaybackStore } from '../../../stores/playbackStore.js'
import { usePlaylistPlaybackStore } from '../../../stores/playlistPlaybackStore.js'
import { mediaApi } from '../../../services/api/mediaApi.js'
import { normalizeMediaType } from '../../../domain/mediaTypes.js'
import { useWatchMedia } from '../hooks/useWatchMedia.js'
import { useComments } from '../hooks/useComments.js'
import CommentSection from '../components/CommentSection.jsx'
import './WatchPage.css'

function formatTimestamp(seconds) {
  const totalSeconds = Math.max(Math.floor(Number(seconds) || 0), 0)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const remainingSeconds = totalSeconds % 60
  const paddedMinutes = String(minutes).padStart(2, '0')
  const paddedSeconds = String(remainingSeconds).padStart(2, '0')

  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${paddedMinutes}:${paddedSeconds}`
  }

  return `${paddedMinutes}:${paddedSeconds}`
}

export default function WatchPage() {
  const [searchParams] = useSearchParams()
  const mediaId = searchParams.get('v')
  const mediaType = normalizeMediaType(searchParams.get('type') || 'video')
  const playlistId = searchParams.get('playlist')
  const startTime = searchParams.get('t')
  const requestSeek = usePlaybackStore((state) => state.requestSeek)
  const playbackInfo = usePlaybackStore((state) => state.playbackInfo)
  const setPlaylistPlayback = usePlaylistPlaybackStore((state) => state.startPlaylist)
  const clearPlaylistPlayback = usePlaylistPlaybackStore((state) => state.clearPlaylist)

  const { currentMedia, loading: mediaLoading, error: mediaError, ready: mediaReady } = useWatchMedia(mediaId, mediaType)
  const playbackInfoMatchesMedia =
    playbackInfo.isLiveKnown && String(playbackInfo.mediaId) === String(mediaId)
  const isLive = playbackInfoMatchesMedia && playbackInfo.isLive

  const comments = useComments(
    mediaId || currentMedia?.id,
    mediaType,
    mediaType !== 'youtube' || mediaReady,
    isLive,
    playbackInfoMatchesMedia,
  )

  useEffect(() => {
    let cancelled = false

    if (!playlistId) {
      clearPlaylistPlayback()
      return undefined
    }

    mediaApi.getPlaylist(playlistId)
      .then((playlist) => {
        if (cancelled) return
        const currentIndex = playlist.items.findIndex((item) =>
          String(item.id) === String(mediaId) &&
          normalizeMediaType(item.type) === mediaType
        )
        if (currentIndex < 0) {
          clearPlaylistPlayback()
          return
        }
        setPlaylistPlayback(playlist, currentIndex)
      })
      .catch((error) => {
        console.error('プレイリストの復元に失敗しました:', error)
        if (!cancelled) clearPlaylistPlayback()
      })

    return () => {
      cancelled = true
    }
  }, [playlistId, mediaId, mediaType, setPlaylistPlayback, clearPlaylistPlayback])

  useEffect(() => {
    document.title = currentMedia ? `${currentMedia.filetitle} - My Video App` : 'My Video App'
  }, [currentMedia])

  useEffect(() => {
    if (startTime === null) return
    const seconds = Number(startTime)
    if (!Number.isFinite(seconds)) return
    requestSeek(seconds)
  }, [mediaId, requestSeek, startTime])

  if (mediaLoading && !currentMedia) {
    return <div className="watch-container"><p>メディアを読み込み中...</p></div>
  }

  if (mediaError) {
    return <div className="watch-container"><p className="watch-error">{mediaError}</p></div>
  }

  return (
    <div className="watch-container">
      <CommentSection
        controller={comments}
        onTimestampClick={(seconds) => requestSeek(seconds)}
        timestamp={formatTimestamp(playbackInfo.currentTime)}
        isLive={isLive}
      />
    </div>
  )
}
