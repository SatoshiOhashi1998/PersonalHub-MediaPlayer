import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { usePlaybackStore } from '../../../stores/playbackStore.js'
import { useQueueStore } from '../../../stores/queueStore.js'
import { usePlaylistPlaybackStore } from '../../../stores/playlistPlaybackStore.js'
import { useSleepTimerStore } from '../../../stores/sleepTimerStore.js'
import { MEDIA_TYPES, normalizeMediaType } from '../../../domain/mediaTypes.js'
import { getMediaRoute } from '../../../domain/media.js'
import { usePlaybackPersistence } from './usePlaybackPersistence.js'
import { useSectionLoop } from './useSectionLoop.js'
import { useSleepTimerFade } from './useSleepTimerFade.js'

export function usePlayerController({
  adapterRef,
  ready,
  currentMedia,
  storagePrefix = null,
  enablePersistence = false,
}) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const currentMediaId = currentMedia?.id ?? null
  const requestedPlaylistId = searchParams.get('playlist')

  const setCurrentMedia = usePlaybackStore((state) => state.setCurrentMedia)
  const seekRequest = usePlaybackStore((state) => state.seekRequest)
  const dequeueNext = useQueueStore((state) => state.dequeueNext)
  const playlistPlayback = usePlaylistPlaybackStore((state) => state)
  const timerSeconds = useSleepTimerStore((state) => state.timerSeconds)
  const timerStartTime = useSleepTimerStore((state) => state.timerStartTime)
  const timerEndTime = useSleepTimerStore((state) => state.timerEndTime)

  const [isLoop, setIsLoop] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const isLoopRef = useRef(false)
  const sectionLoopRef = useRef({ enabled: false, start: 0, end: 0 })
  const lastSeekTokenRef = useRef(null)

  const updatePlayingState = useCallback((value) => {
    setIsPlaying(value)
  }, [])

  const togglePlay = useCallback(async () => {
    if (!ready || !adapterRef.current) return
    const adapter = adapterRef.current

    if (adapter.isPlaying()) {
      adapter.pause()
      setIsPlaying(false)
      return
    }

    try {
      await adapter.play()
      setIsPlaying(true)
    } catch (error) {
      console.error('再生に失敗しました:', error)
    }
  }, [adapterRef, ready])

  useEffect(() => {
    if (!ready || !adapterRef.current) {
      setIsPlaying(false)
      return
    }
    setIsPlaying(adapterRef.current.isPlaying())
  }, [adapterRef, ready])

  useEffect(() => {
    isLoopRef.current = isLoop
  }, [isLoop])

  const sectionLoop = useSectionLoop(adapterRef, ready)

  useEffect(() => {
    sectionLoopRef.current = {
      enabled: sectionLoop.isSectionLoop,
      start: sectionLoop.startTime,
      end: sectionLoop.endTime,
    }
  }, [sectionLoop.endTime, sectionLoop.isSectionLoop, sectionLoop.startTime])

  const skipRestore = Boolean(searchParams.get('t'))

  // Playlist playback is a continuous listening/watching session. Do not
  // restore or overwrite the standalone media resume position in this mode.
  usePlaybackPersistence({
    adapterRef,
    ready,
    mediaId: currentMediaId,
    storagePrefix: enablePersistence && !requestedPlaylistId ? storagePrefix : null,
    skipRestore,
  })

  useSleepTimerFade({
    adapterRef,
    ready,
    timerStartTime,
    timerEndTime,
    timerSeconds,
  })

  useEffect(() => {
    if (timerSeconds === 0 && adapterRef.current) adapterRef.current.pause()
  }, [adapterRef, timerSeconds])

  useEffect(() => {
    const request = seekRequest
    if (!request || !ready || request.token === lastSeekTokenRef.current) return
    const seconds = Number(request.seconds)
    if (Number.isFinite(seconds)) {
      adapterRef.current?.seek(seconds)
      lastSeekTokenRef.current = request.token
    }
  }, [adapterRef, ready, seekRequest])

  useEffect(() => {
    lastSeekTokenRef.current = null
  }, [currentMediaId])

  const handleEnded = useCallback(async () => {
    const adapter = adapterRef.current
    if (!adapter) return

    if (isLoopRef.current) {
      adapter.seek(0)
      try { await adapter.play() } catch { /* autoplay restrictions */ }
      return
    }

    const section = sectionLoopRef.current
    if (section.enabled && section.end > section.start) {
      adapter.seek(section.start)
      try { await adapter.play() } catch { /* autoplay restrictions */ }
      return
    }

    // The URL is the source of truth; never fall back to the temporary queue
    // while a playlist URL is still being restored after a reload.
    if (requestedPlaylistId) {
      if (String(playlistPlayback.playlistId) !== String(requestedPlaylistId)) return

      // Playlist playback keeps its complete item list visible, including played items.
      const nextIndex = playlistPlayback.currentIndex + 1
      const nextMedia = playlistPlayback.items[nextIndex]
      if (!nextMedia) return
      playlistPlayback.setCurrentIndex(nextIndex)
      setCurrentMedia(nextMedia)
      navigate(getMediaRoute(nextMedia, playlistPlayback.playlistId))
      return
    }

    const nextMedia = dequeueNext()
    if (!nextMedia) return
    setCurrentMedia(nextMedia)
    const mediaType = normalizeMediaType(nextMedia.type || MEDIA_TYPES.VIDEO)
    navigate(`/watch?v=${encodeURIComponent(nextMedia.id)}&type=${encodeURIComponent(mediaType)}`)
  }, [adapterRef, dequeueNext, navigate, playlistPlayback, requestedPlaylistId, setCurrentMedia])

  const toggleLoop = () => setIsLoop((value) => !value)
  const skip = (seconds) => {
    const adapter = adapterRef.current
    if (adapter) adapter.seek(adapter.getCurrentTime() + seconds)
  }
  const changeVolume = (amount) => {
    const adapter = adapterRef.current
    if (adapter) adapter.setVolume(Math.min(Math.max(adapter.getVolume() + amount, 0), 1))
  }

  return {
    isLoop,
    toggleLoop,
    ...sectionLoop,
    handleEnded,
    skip,
    changeVolume,
    togglePlay,
    isPlaying,
    updatePlayingState,
  }
}
