import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getMediaRoute } from '../../../domain/media.js'
import AddToPlaylistButton from '../../playlists/components/AddToPlaylistButton.jsx'

export default function MediaCard({ media, added, playlistMenuOpen, onPlaylistMenuToggle, onSelect, onAddQueue }) {
  const [mobileActionsOpen, setMobileActionsOpen] = useState(false)

  const handleAddQueue = (event) => {
    onAddQueue(event, media)
    setMobileActionsOpen(false)
  }

  return (
    <article className={`media-card ${playlistMenuOpen ? 'playlist-menu-open' : ''}`}>
      <Link
        to={getMediaRoute(media)}
        className="media-link"
        onClick={() => onSelect(media)}
      >
        <div className="thumbnail-placeholder">
          {media.thumbnail ? (
            <img src={media.thumbnail} alt={media.filetitle} />
          ) : (
            <span>{media.type === 'audio' ? '音声' : 'サムネイル'}</span>
          )}
        </div>
        <div className="media-info">
          <h3>{media.filetitle}</h3>
          <p className="dir-text">{media.dirpath || ''}</p>
        </div>
      </Link>

      <div className="desktop-media-actions">
        <AddToPlaylistButton media={media} compact open={playlistMenuOpen} onOpenChange={onPlaylistMenuToggle} />
        <button
          className={`add-queue-btn ${added ? 'added' : ''}`}
          onClick={(event) => onAddQueue(event, media)}
        >
          {added ? '追加しました！' : 'キューに追加'}
        </button>
      </div>

      <div className="mobile-media-actions">
        <button
          type="button"
          className="mobile-media-actions-trigger"
          aria-label="動画の操作"
          aria-expanded={mobileActionsOpen}
          onClick={() => setMobileActionsOpen((open) => !open)}
        >
          <span aria-hidden="true">⋮</span>
        </button>
        {mobileActionsOpen && (
          <div className="mobile-actions-backdrop" onClick={() => setMobileActionsOpen(false)}>
            <section
              className="mobile-actions-sheet"
              role="dialog"
              aria-label="動画の操作"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mobile-actions-sheet-handle" />
              <div className="mobile-actions-sheet-title">
                <strong>動画の操作</strong>
                <button type="button" aria-label="閉じる" onClick={() => setMobileActionsOpen(false)}>×</button>
              </div>
              <AddToPlaylistButton media={media} compact />
              <button
                type="button"
                className={`mobile-action-item ${added ? 'added' : ''}`}
                onClick={handleAddQueue}
              >
                <span aria-hidden="true">＋</span>
                {added ? 'キューに追加しました' : 'キューに追加'}
              </button>
            </section>
          </div>
        )}
      </div>
    </article>
  )
}
