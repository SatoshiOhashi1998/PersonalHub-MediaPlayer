import { useEffect, useState } from 'react'
import { youtubeApi } from '../../../services/api/youtubeApi.js'
import './YouTubePlaylistControl.css'

export default function YouTubePlaylistControl({ media }) {
  const oauthCompleted = new URLSearchParams(window.location.search).get('youtube_oauth') === 'connected'
  const [isOpen, setIsOpen] = useState(oauthCompleted)
  const [connected, setConnected] = useState(false)
  const [playlists, setPlaylists] = useState([])
  const [selectedPlaylist, setSelectedPlaylist] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(oauthCompleted ? 'Googleアカウントと連携しました。' : '')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isOpen) return undefined

    let active = true
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const status = await youtubeApi.getPlaylistAuthStatus()
        if (!active) return
        setConnected(Boolean(status.connected))
        if (status.connected) {
          const items = await youtubeApi.getPlaylists()
          if (!active) return
          setPlaylists(items)
          setSelectedPlaylist((current) => (
            items.some((item) => item.id === current) ? current : (items[0]?.id || '')
          ))
        } else {
          setPlaylists([])
          setSelectedPlaylist('')
        }
      } catch {
        if (active) setError('YouTube連携状態を取得できませんでした。')
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => { active = false }
  }, [isOpen])

  const handleAdd = async () => {
    if (!selectedPlaylist || !media?.id) return
    setSaving(true)
    setMessage('')
    setError('')
    try {
      await youtubeApi.addVideoToPlaylist(selectedPlaylist, String(media.id))
      setMessage('プレイリストに追加しました。')
    } catch (err) {
      setError(err.response?.data?.error || 'プレイリストへの追加に失敗しました。')
    } finally {
      setSaving(false)
    }
  }

  const handleDisconnect = async () => {
    try {
      await youtubeApi.disconnectPlaylistAccount()
      setConnected(false)
      setPlaylists([])
      setSelectedPlaylist('')
      setMessage('YouTubeアカウントの連携を解除しました。')
    } catch {
      setError('連携解除に失敗しました。')
    }
  }

  return (
    <div className="youtube-playlist-menu">
      <button
        type="button"
        className="youtube-playlist-trigger"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        onClick={() => setIsOpen((open) => !open)}
      >
        🎵 プレイリスト
      </button>

      {isOpen && (
        <section className="youtube-playlist-popover" aria-label="YouTubeプレイリスト操作">
          <div className="youtube-playlist-heading">
            <strong>プレイリストに追加</strong>
            <button
              type="button"
              className="youtube-playlist-close"
              aria-label="閉じる"
              onClick={() => setIsOpen(false)}
            >
              ×
            </button>
          </div>

          {loading ? (
            <p className="youtube-playlist-muted">読み込み中...</p>
          ) : !connected ? (
            <button
              type="button"
              className="youtube-playlist-connect"
              onClick={() => youtubeApi.startPlaylistAccountAuth()}
            >
              Googleアカウントを連携
            </button>
          ) : (
            <>
              <div className="youtube-playlist-actions">
                <select
                  aria-label="追加先プレイリスト"
                  value={selectedPlaylist}
                  onChange={(event) => {
                    setSelectedPlaylist(event.target.value)
                    setMessage('')
                  }}
                  disabled={playlists.length === 0 || saving}
                >
                  {playlists.length === 0 ? (
                    <option value="">プレイリストがありません</option>
                  ) : playlists.map((playlist) => (
                    <option key={playlist.id} value={playlist.id}>
                      {playlist.title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="youtube-playlist-add"
                  onClick={handleAdd}
                  disabled={!selectedPlaylist || saving}
                >
                  {saving ? '追加中...' : '追加'}
                </button>
              </div>
              <button
                type="button"
                className="youtube-playlist-text-button"
                onClick={handleDisconnect}
              >
                Googleアカウントの連携解除
              </button>
            </>
          )}

          {message && <p className="youtube-playlist-message">{message}</p>}
          {error && <p className="youtube-playlist-error" role="alert">{error}</p>}
        </section>
      )}
    </div>
  )
}
