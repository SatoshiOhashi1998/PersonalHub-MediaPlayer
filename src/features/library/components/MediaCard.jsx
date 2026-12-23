import { Link } from 'react-router-dom'
import { getMediaRoute } from '../../../domain/media.js'
import AddToPlaylistButton from '../../playlists/components/AddToPlaylistButton.jsx'

export default function MediaCard({ media, added, playlistMenuOpen, onPlaylistMenuToggle, onSelect, onAddQueue }) {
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

      <AddToPlaylistButton media={media} compact open={playlistMenuOpen} onOpenChange={onPlaylistMenuToggle} />

      <button
        className={`add-queue-btn ${added ? 'added' : ''}`}
        onClick={(event) => onAddQueue(event, media)}
      >
        {added ? '追加しました！' : 'キューに追加'}
      </button>
    </article>
  )
}
