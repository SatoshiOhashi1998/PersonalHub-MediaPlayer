import { useEffect, useRef, useState } from 'react'
import { usePlaybackStore } from '../../../stores/playbackStore.js'
import { watchLaterApi } from '../../../services/api/watchLaterApi.js'
import { createYouTubeAdapter, loadYouTubeIframeApi } from '../adapters/YouTubeAdapter.js'
import { usePlayerController } from '../hooks/usePlayerController.js'
import PlaybackControls from './PlaybackControls.jsx'
import DownloadModal from '../../download/components/DownloadModal.jsx'
import { useScreenWakeLock } from '../hooks/useScreenWakeLock.js'
import MiniPlayerControls from './MiniPlayerControls.jsx'
import YouTubePlaylistControl from './YouTubePlaylistControl.jsx'

export default function YouTubePlayer({ media, mode = 'watch' }) {
  const playerRef = useRef(null)
  const containerRef = useRef(null)
  const adapterRef = useRef(null)
  const handleEndedRef = useRef(null)
  const previousDurationRef = useRef(null)
  const detectedLiveRef = useRef(false)
  const liveDetectionKnownRef = useRef(false)
  const liveClockRef = useRef(null)

  const [ready, setReady] = useState(false)
  const [isDownloadOpen, setIsDownloadOpen] = useState(false)
  const [isAddingToWatchLater, setIsAddingToWatchLater] = useState(false)
  const [watchLaterMessage, setWatchLaterMessage] = useState('')

  const setCurrentMedia = usePlaybackStore((state) => state.setCurrentMedia)
  const setPlaybackInfo = usePlaybackStore((state) => state.setPlaybackInfo)

  const controller = usePlayerController({
    adapterRef,
    ready,
    currentMedia: media,
    enablePersistence: false,
  })

  useScreenWakeLock(true)

  useEffect(() => {
    console.log('YouTubePlayer MOUNT')

    return () => {
      console.log('YouTubePlayer UNMOUNT')
    }
  }, [])

  console.log('YouTubePlayer render:', media.id)

  useEffect(() => {
    setCurrentMedia(media)
  }, [media, setCurrentMedia])

  useEffect(() => {
    setWatchLaterMessage('')
  }, [media.id])

  const addToWatchLater = async () => {
    if (isAddingToWatchLater) return
    setIsAddingToWatchLater(true)
    setWatchLaterMessage('')
    try {
      const result = await watchLaterApi.addVideo(media)
      setWatchLaterMessage(
        result?.inserted === 0
          ? 'あとでみるに追加済みです'
          : 'あとでみるに追加しました',
      )
    } catch (error) {
      console.error('あとでみるへの追加に失敗しました:', error)
      setWatchLaterMessage(
        error.response?.data?.error || 'あとでみるへの追加に失敗しました',
      )
    } finally {
      setIsAddingToWatchLater(false)
    }
  }

  // 常に最新の handleEnded を保持する
  useEffect(() => {
    handleEndedRef.current = controller.handleEnded
  }, [controller.handleEnded])

  // YouTube Player の生成・破棄は media.id の変更だけをトリガーにする
  useEffect(() => {
    let disposed = false

    console.log('YouTubePlayer effect:', {
      mediaId: media.id,
      media,
      handleEnded: controller.handleEnded,
    })

    setReady(false)
    adapterRef.current = null

    loadYouTubeIframeApi()
      .then((YT) => {
        if (disposed || !containerRef.current) return

        playerRef.current?.destroy?.()

        playerRef.current = new YT.Player(containerRef.current, {
          videoId: media.id,
          playerVars: {
            autoplay: 0,
          },
          events: {
            onReady: (event) => {
              if (disposed) return

              adapterRef.current = createYouTubeAdapter(event.target)
              setReady(true)
            },

            onStateChange: (event) => {
              if (event.data === YT.PlayerState.PLAYING) {
                controller.updatePlayingState(true)
              } else if (
                event.data === YT.PlayerState.PAUSED ||
                event.data === YT.PlayerState.ENDED
              ) {
                controller.updatePlayingState(false)
              }

              if (event.data === YT.PlayerState.ENDED) {
                handleEndedRef.current?.()
              }
            },
          },
        })
      })
      .catch((error) => {
        console.error(
          'YouTubeプレイヤーの初期化に失敗しました:',
          error,
        )
      })

    return () => {
      console.log('YouTubePlayer cleanup:', media.id)

      disposed = true

      playerRef.current?.destroy?.()
      playerRef.current = null

      adapterRef.current = null
      setReady(false)
    }
  }, [media.id])

  // ライブ配信では getDuration() が配信経過に合わせて増加する。
  // ライブ判定後はプレイヤーAPIの値が一時的に停滞しても、
  // performance.now() を使った経過時計で表示が止まらないようにする。
  useEffect(() => {
    if (!ready) {
      previousDurationRef.current = null
      detectedLiveRef.current = false
      liveDetectionKnownRef.current = false
      liveClockRef.current = null
      setPlaybackInfo({ currentTime: 0, isLive: false, isLiveKnown: false, mediaId: media.id })
      return undefined
    }

    const updatePlaybackInfo = () => {
      const adapter = adapterRef.current
      if (!adapter) return

      const now = performance.now()
      const duration = Number(adapter.getDuration?.()) || 0
      if (duration > 0) {
        const previousDuration = previousDurationRef.current
        if (previousDuration !== null) {
          liveDetectionKnownRef.current = true
        }

        // 初回のメタデータ読み込みによる 0 → duration の変化は判定に使わない。
        if (
          previousDuration !== null &&
          duration > previousDuration + 0.5
        ) {
          detectedLiveRef.current = true
        }

        previousDurationRef.current = duration
      }

      const isLive = detectedLiveRef.current
      const isLiveKnown = liveDetectionKnownRef.current
      let currentTime

      if (isLive) {
        if (!liveClockRef.current) {
          liveClockRef.current = {
            baseTime: duration,
            startedAt: now,
          }
        }

        // プレイヤーAPIの経過時間とローカル時計のうち、大きい方を採用する。
        // APIの値が一時的に更新されなくても、次の実行時に遅れを取り戻せる。
        const fallbackTime =
          liveClockRef.current.baseTime +
          (now - liveClockRef.current.startedAt) / 1000
        currentTime = Math.max(duration, fallbackTime)

        if (duration > fallbackTime) {
          liveClockRef.current = {
            baseTime: duration,
            startedAt: now,
          }
        }
      } else {
        currentTime = adapter.getCurrentTime?.()
      }

      setPlaybackInfo({
        mediaId: media.id,
        isLive,
        isLiveKnown,
        currentTime: Number.isFinite(Number(currentTime))
          ? Math.max(Number(currentTime), 0)
          : 0,
      })
    }

    updatePlaybackInfo()
    const intervalId = window.setInterval(updatePlaybackInfo, 1000)

    return () => window.clearInterval(intervalId)
  }, [ready, setPlaybackInfo])

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      try {
        await document
          .querySelector('.youtube-player-container')
          ?.requestFullscreen()
      } catch (error) {
        console.error('全画面表示に失敗しました:', error)
      }
    } else {
      await document.exitFullscreen()
    }
  }

  return (
    <>
      <div className="youtube-player-title-row">
        <h3>YouTube再生中: {media.filetitle}</h3>

        <div className="youtube-player-actions">
          {mode === 'watch' && (
            <>
              <YouTubePlaylistControl media={media} />
              <button
                type="button"
                onClick={addToWatchLater}
                disabled={isAddingToWatchLater}
              >
                {isAddingToWatchLater ? '追加中...' : '＋ あとでみる'}
              </button>
            </>
          )}
          <button onClick={() => setIsDownloadOpen(true)}>
            📥 ダウンロード
          </button>
        </div>
      </div>
      {mode === 'watch' && watchLaterMessage && (
        <p className="youtube-watch-later-message" role="status" aria-live="polite">
          {watchLaterMessage}
        </p>
      )}

      <div
        className={
          mode === 'mini'
            ? 'youtube-player-container youtube-player-mini'
            : 'youtube-player-container'
        }
      >
        <div ref={containerRef} />
      </div>

      {mode === 'watch' && (
        <PlaybackControls
          media={media}
          isLoop={controller.isLoop}
          toggleLoop={controller.toggleLoop}
          isSectionLoop={controller.isSectionLoop}
          toggleSectionLoop={controller.toggleSectionLoop}
          onRewind={() => controller.skip(-10)}
          onForward={() => controller.skip(10)}
          onVolumeDown={() => controller.changeVolume(-0.1)}
          onVolumeUp={() => controller.changeVolume(0.1)}
          onFullscreen={toggleFullscreen}
          showFullscreen
          sectionLoop={{
            startInput: controller.startInput,
            setStartInput: controller.setStartInput,
            handleStartBlur: controller.handleStartBlur,
            endInput: controller.endInput,
            setEndInput: controller.setEndInput,
            handleEndBlur: controller.handleEndBlur,
          }}
        />
      )}

      {mode === 'mini' && (
        <MiniPlayerControls
          media={media}
          isPlaying={controller.isPlaying}
          onPlayPause={controller.togglePlay}
        />
      )}

      <DownloadModal
        videoId={media.id}
        isOpen={isDownloadOpen}
        onClose={() => setIsDownloadOpen(false)}
      />
    </>
  )
}
