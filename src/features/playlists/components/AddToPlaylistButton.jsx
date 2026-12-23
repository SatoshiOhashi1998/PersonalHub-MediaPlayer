import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { mediaApi } from '../../../services/api/mediaApi.js'
import './AddToPlaylistButton.css'

export default function AddToPlaylistButton({ media, compact = false, open: controlledOpen, onOpenChange }) {
  const navigate = useNavigate()
  const controlRef = useRef(null)
  const [localOpen, setLocalOpen] = useState(false)
  const open = controlledOpen ?? localOpen
  const setOpen = onOpenChange ?? setLocalOpen

  useEffect(() => {
    if (!open) return undefined

    const handlePointerDown = (event) => {
      if (!controlRef.current?.contains(event.target)) {
        setOpen(false)
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, setOpen])
  const [loading, setLoading] = useState(false)
  const [playlists, setPlaylists] = useState([])
  const [membership, setMembership] = useState({})
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')


  const openMenu = async () => {
    if (open) {
      setOpen(false)
      return
    }
    setOpen(true)
    setLoading(true)
    setError('')
    setMessage('')
    try {
      const list = await mediaApi.getPlaylists()
      const details = await Promise.all(list.map((item) => mediaApi.getPlaylist(item.id)))
      setPlaylists(list)
      setMembership(Object.fromEntries(details.map((detail) => [
        detail.id,
        detail.items.some((item) => item.id === media.id && item.type === media.type),
      ])))
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'プレイリストを取得できませんでした')
    } finally {
      setLoading(false)
    }
  }

  const addToPlaylist = async (playlist) => {
    setLoading(true)
    setError('')
    setMessage('')
    try {
      await mediaApi.addPlaylistItem(playlist.id, media)
      setMembership((current) => ({ ...current, [playlist.id]: true }))
      setMessage(`「${playlist.name}」に追加しました`)
    } catch (err) {
      if (err.response?.status === 409) {
        setMembership((current) => ({ ...current, [playlist.id]: true }))
        setMessage('このプレイリストには追加済みです')
      } else {
        setError(err.response?.data?.message || err.response?.data?.error || err.message || '追加に失敗しました')
      }
    } finally {
      setLoading(false)
    }
  }

  const createAndAdd = async () => {
    const name = window.prompt('新しいプレイリスト名を入力してください')
    if (!name?.trim()) return
    setLoading(true)
    setError('')
    setMessage('')
    try {
      const created = await mediaApi.createPlaylist(name.trim())
      await mediaApi.addPlaylistItem(created.id, media)
      setPlaylists((current) => [{ ...created, item_count: 1 }, ...current])
      setMembership((current) => ({ ...current, [created.id]: true }))
      setMessage(`「${created.name}」を作成して追加しました`)
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || err.message || '作成・追加に失敗しました')
    } finally {
      setLoading(false)
    }
  }

  if (!media?.id || !['video', 'audio'].includes(media.type)) return null

  return (
    <div ref={controlRef} className={`add-playlist-control ${compact ? 'compact' : ''} ${open ? 'is-open' : ''}`}>
      <button type="button" className="add-playlist-trigger" onClick={openMenu} aria-expanded={open}>
        ♡ <span>プレイリストに追加</span>
      </button>
      {open && (
        <div className="add-playlist-menu">
          <div className="add-playlist-menu-header">
            <strong>プレイリストに追加</strong>
            <button type="button" onClick={() => setOpen(false)} aria-label="閉じる">×</button>
          </div>
          {loading && <p className="add-playlist-message">処理中...</p>}
          {!loading && playlists.length === 0 && <p className="add-playlist-message">プレイリストがありません</p>}
          <div className="add-playlist-options">
            {playlists.map((playlist) => (
              <button type="button" key={playlist.id} disabled={loading || membership[playlist.id]}
                onClick={() => addToPlaylist(playlist)}>
                <span>{playlist.name}<small>{playlist.item_count ?? 0} 件</small></span>
                <span>{membership[playlist.id] ? '追加済み' : '追加'}</span>
              </button>
            ))}
          </div>
          {error && <p className="add-playlist-error">{error}</p>}
          {message && <p className="add-playlist-success">{message}</p>}
          <div className="add-playlist-footer">
            <button type="button" onClick={createAndAdd} disabled={loading}>＋ 新しいプレイリストを作成</button>
            <button type="button" onClick={() => { setOpen(false); navigate('/playlists') }}>管理画面を開く</button>
          </div>
        </div>
      )}
    </div>
  )
}
