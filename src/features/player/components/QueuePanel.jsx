import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePlaybackStore } from '../../../stores/playbackStore.js'
import { useQueueStore } from '../../../stores/queueStore.js'
import { usePlaylistPlaybackStore } from '../../../stores/playlistPlaybackStore.js'
import { getMediaRoute } from '../../../domain/media.js'

export default function QueuePanel() {
  const navigate = useNavigate()
  const queue = useQueueStore((state) => state.queue)
  const removeFromQueue = useQueueStore((state) => state.removeFromQueue)
  const reorderQueue = useQueueStore((state) => state.reorderQueue)
  const setCurrentMedia = usePlaybackStore((state) => state.setCurrentMedia)
  const playlistPlayback = usePlaylistPlaybackStore((state) => state)
  const [draggedIndex, setDraggedIndex] = useState(null)

  const handleDragStart = (event, index) => {
    setDraggedIndex(index)
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', String(index))
  }

  const handleDragOver = (event) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
  }

  const handleDrop = (event, targetIndex) => {
    event.preventDefault()
    const sourceIndex = Number(event.dataTransfer.getData('text/plain'))
    const actualSource = draggedIndex ?? sourceIndex
    if (!Number.isInteger(actualSource) || actualSource === targetIndex) {
      setDraggedIndex(null)
      return
    }
    reorderQueue(actualSource, targetIndex)
    setDraggedIndex(null)
  }

  if (playlistPlayback.playlistId) {
    const items = playlistPlayback.items
    if (!items.length) return null

    const handlePlaylistSelect = (media, index) => {
      playlistPlayback.setCurrentIndex(index)
      setCurrentMedia(media)
      navigate(getMediaRoute(media, playlistPlayback.playlistId))
    }

    return (
      <aside className="queue-panel playlist-queue-panel">
        <h3>{playlistPlayback.playlistName || 'プレイリスト'} ({items.length})</h3>
        <ul>
          {items.map((media, index) => {
            const isCurrent = index === playlistPlayback.currentIndex
            const isPlayed = index < playlistPlayback.currentIndex
            return (
              <li
                key={`${media.type || 'video'}-${media.id || index}`}
                className={isCurrent ? 'queue-item-current' : isPlayed ? 'queue-item-played' : 'queue-item-upcoming'}
              >
                <button
                  className="queue-item-title"
                  aria-current={isCurrent ? 'true' : undefined}
                  onClick={() => handlePlaylistSelect(media, index)}
                >
                  <span className="queue-item-status">
                    {isCurrent ? '再生中' : isPlayed ? '再生済み' : '未再生'}
                  </span>
                  {media.filetitle}
                </button>
              </li>
            )
          })}
        </ul>
      </aside>
    )
  }

  if (queue.length === 0) return null

  const handleSelect = (media, index) => {
    removeFromQueue(index)
    setCurrentMedia(media)
    navigate(getMediaRoute(media))
  }

  return (
    <aside className="queue-panel">
      <h3>再生キュー ({queue.length})</h3>
      <ul>
        {queue.map((media, index) => (
          <li
            key={`${media.type || 'video'}-${media.id || index}`}
            draggable
            onDragStart={(event) => handleDragStart(event, index)}
            onDragOver={handleDragOver}
            onDrop={(event) => handleDrop(event, index)}
          >
            <button className="queue-item-title" onClick={() => handleSelect(media, index)}>
              {media.filetitle}
            </button>
            <button
              className="queue-remove-button"
              aria-label={`${media.filetitle}をキューから削除`}
              onClick={() => removeFromQueue(index)}
            >
              削除
            </button>
          </li>
        ))}
      </ul>
    </aside>
  )
}
