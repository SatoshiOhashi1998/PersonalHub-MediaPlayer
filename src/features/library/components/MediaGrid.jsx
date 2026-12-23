import MediaCard from './MediaCard.jsx'

export default function MediaGrid({ items, addedId, openPlaylistMediaKey, onPlaylistMenuToggle, onSelect, onAddQueue }) {
  return (
    <div className="media-grid">
      {items.map((media) => (
        <MediaCard
          key={`${media.type}-${media.id}`}
          media={media}
          added={addedId === media.id}
          playlistMenuOpen={openPlaylistMediaKey === `${media.type}-${media.id}`}
          onPlaylistMenuToggle={(nextOpen) => onPlaylistMenuToggle(`${media.type}-${media.id}`, nextOpen)}
          onSelect={onSelect}
          onAddQueue={onAddQueue}
        />
      ))}
    </div>
  )
}
