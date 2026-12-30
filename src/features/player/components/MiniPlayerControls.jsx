import { useNavigate } from 'react-router-dom'
import { usePlaybackStore } from '../../../stores/playbackStore.js'

export default function MiniPlayerControls({
  media,
  isPlaying,
  onPlayPause,
}) {
  const navigate = useNavigate()
  const setCurrentMedia = usePlaybackStore((state) => state.setCurrentMedia)

  const handleWatch = () => {
    navigate(
      `/watch?v=${encodeURIComponent(media.id)}&type=${encodeURIComponent(media.type)}`,
    )
  }

  const handleClose = () => {
    setCurrentMedia(null)
  }

  return (
    <div className="mini-player-controls">
      <button onClick={onPlayPause} aria-label={isPlaying ? '一時停止' : '再生'}>
        {isPlaying ? '❚❚' : '▶'}
      </button>

      <button
        onClick={handleWatch}
        aria-label="視聴ページを開く"
        title="視聴ページを開く"
      >
        ↗
      </button>

      <button
        onClick={handleClose}
        aria-label="ミニプレイヤーを閉じる"
        title="ミニプレイヤーを閉じる"
      >
        ✕
      </button>
    </div>
  )
}
