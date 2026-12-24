import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { mediaApi } from '../../../services/api/mediaApi.js'
import { usePlaybackStore } from '../../../stores/playbackStore.js'
import { useQueueStore } from '../../../stores/queueStore.js'
import { usePlaylistPlaybackStore } from '../../../stores/playlistPlaybackStore.js'
import { getMediaRoute } from '../../../domain/media.js'
import './PlaylistsPage.css'

const sortPlaylistsByUpdatedAt = (items) => [...items].sort((a, b) => {
  const updatedAtA = Date.parse(a.updated_at || '') || 0
  const updatedAtB = Date.parse(b.updated_at || '') || 0
  return updatedAtB - updatedAtA || Number(b.id) - Number(a.id)
})

export default function PlaylistsPage() {
  const navigate = useNavigate()
  const { playlistId } = useParams()
  const setCurrentMedia = usePlaybackStore((state) => state.setCurrentMedia)
  const clearQueue = useQueueStore((state) => state.clearQueue)
  const startPlaylist = usePlaylistPlaybackStore((state) => state.startPlaylist)
  const [playlists, setPlaylists] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [playlist, setPlaylist] = useState(null)
  const [name, setName] = useState('')
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [draggedIndex, setDraggedIndex] = useState(null)

  const loadPlaylists = async (preferredId = selectedId) => {
    const data = sortPlaylistsByUpdatedAt(await mediaApi.getPlaylists())
    setPlaylists(data)
    const nextId = preferredId && data.some((item) => String(item.id) === String(preferredId))
      ? preferredId
      : data[0]?.id ?? null
    setSelectedId(nextId)
    window.dispatchEvent(new Event('media-playlists-updated'))
    if (nextId) {
      navigate(`/playlists/${nextId}`)
    } else {
      setPlaylist(null)
      setName('')
      navigate('/playlists')
    }
  }

  useEffect(() => {
    mediaApi.getPlaylists()
      .then((items) => {
        const data = sortPlaylistsByUpdatedAt(items)
        setPlaylists(data)
        if (!playlistId && data.length) {
          navigate(`/playlists/${data[0].id}`, { replace: true })
        }
      })
      .catch((err) => setError(err.message || 'プレイリストを読み込めませんでした'))
  }, [])

  useEffect(() => {
    if (!playlistId) {
      setSelectedId(null)
      setPlaylist(null)
      setName('')
      return
    }

    let active = true
    setSelectedId(playlistId)
    mediaApi.getPlaylist(playlistId)
      .then((detail) => {
        if (!active) return
        setPlaylist(detail)
        setName(detail.name)
      })
      .catch((err) => {
        if (active) setError(err.message || 'プレイリストを読み込めませんでした')
      })
    return () => { active = false }
  }, [playlistId])

  const refreshSelected = async () => {
    if (!selectedId) return
    const detail = await mediaApi.getPlaylist(selectedId)
    setPlaylist(detail)
    setName(detail.name)
  }

  const createPlaylist = async () => {
    const value = window.prompt('プレイリスト名を入力してください')
    if (!value?.trim()) return
    try {
      const created = await mediaApi.createPlaylist(value.trim())
      await loadPlaylists(created.id)
    } catch (err) {
      setError(err.message || '作成に失敗しました')
    }
  }

  const renamePlaylist = async () => {
    if (!playlist || !name.trim()) return
    try {
      await mediaApi.renamePlaylist(playlist.id, name.trim())
      await loadPlaylists(playlist.id)
    } catch (err) {
      setError(err.message || '名前を変更できませんでした')
    }
  }

  const deletePlaylist = async () => {
    if (!playlist || !window.confirm(`「${playlist.name}」を削除しますか？`)) return
    try {
      await mediaApi.deletePlaylist(playlist.id)
      await loadPlaylists(null)
    } catch (err) {
      setError(err.message || '削除に失敗しました')
    }
  }

  const searchMedia = async (event) => {
    event.preventDefault()
    if (!query.trim()) return
    setLoading(true)
    setError('')
    try {
      setResults(await mediaApi.search(query.trim()))
    } catch (err) {
      setError(err.message || 'メディアを検索できませんでした')
    } finally {
      setLoading(false)
    }
  }

  const addMedia = async (media) => {
    if (!playlist) return
    try {
      const updated = await mediaApi.addPlaylistItem(playlist.id, media)
      setPlaylist(updated)
      window.dispatchEvent(new Event('media-playlists-updated'))
      setPlaylists((current) => current.map((item) => item.id === updated.id
        ? { ...item, item_count: updated.item_count }
        : item))
    } catch (err) {
      setError(err.response?.data?.error || err.message || '追加に失敗しました')
    }
  }

  const removeMedia = async (item) => {
    try {
      const updated = await mediaApi.removePlaylistItem(playlist.id, item.playlist_item_id)
      setPlaylist(updated)
    } catch (err) {
      setError(err.message || '削除に失敗しました')
    }
  }

  const reorder = async (from, to) => {
    if (from === to || !playlist) return
    const next = [...playlist.items]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    setPlaylist({ ...playlist, items: next })
    setDraggedIndex(null)
    try {
      const updated = await mediaApi.reorderPlaylistItems(playlist.id, next.map((item) => item.playlist_item_id))
      setPlaylist(updated)
    } catch (err) {
      setError(err.message || '並び替えを保存できませんでした')
      await refreshSelected()
    }
  }

  const playMedia = (media, index) => {
    if (!playlist) return
    clearQueue()
    startPlaylist(playlist, index)
    setCurrentMedia(media)
    navigate(getMediaRoute(media, playlist.id))
  }

  const playPlaylist = () => {
    if (!playlist?.items.length) return
    playMedia(playlist.items[0], 0)
  }

  return (
    <div className="playlists-page">
      <div className="playlists-heading">
        <div><h1>プレイリスト</h1><p>動画・音声をまとめて管理できます</p></div>
        <button onClick={createPlaylist}>＋ 新規作成</button>
      </div>
      {error && <p className="playlist-error">{error}</p>}
      <div className="playlists-layout">
        <aside className="playlist-sidebar">
          <h2>マイプレイリスト</h2>
          {playlists.length === 0 && <p className="playlist-muted">プレイリストがありません</p>}
          {playlists.map((item) => (
            <button key={item.id} className={String(selectedId) === String(item.id) ? 'selected' : ''} onClick={() => navigate(`/playlists/${item.id}`)}>
              <span>{item.name}</span><small>{item.item_count} 件</small>
            </button>
          ))}
        </aside>
        <section className="playlist-main">
          {!playlist ? <p className="playlist-muted">プレイリストを作成してください。</p> : <>
            <div className="playlist-title-row">
              <input value={name} onChange={(event) => setName(event.target.value)} aria-label="プレイリスト名" />
              <button onClick={renamePlaylist}>名前を保存</button>
              <button className="playlist-danger" onClick={deletePlaylist}>削除</button>
            </div>
            <div className="playlist-items-heading"><h2>登録メディア ({playlist.items.length})</h2><button disabled={!playlist.items.length} onClick={playPlaylist}>このプレイリストを再生</button></div>
            {playlist.items.length === 0 && <p className="playlist-muted">メディアを追加してください。</p>}
            <ul className="playlist-items">
              {playlist.items.map((item, index) => (
                <li key={item.playlist_item_id} draggable
                  onDragStart={(event) => { setDraggedIndex(index); event.dataTransfer.setData('text/plain', String(index)); event.dataTransfer.effectAllowed = 'move' }}
                  onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = 'move' }}
                  onDrop={(event) => { event.preventDefault(); const source = draggedIndex ?? Number(event.dataTransfer.getData('text/plain')); if (Number.isInteger(source)) reorder(source, index) }}>
                  <span className="playlist-drag">⠿</span>
                  {item.thumbnail_url && <img src={item.thumbnail_url} alt="" />}
                  <button className="playlist-item-title" onClick={() => playMedia(item, index)}>
                    <small>{item.type === 'audio' ? '音声' : '動画'}</small>{item.filetitle}
                  </button>
                  <button className="playlist-remove" onClick={() => removeMedia(item)}>削除</button>
                </li>
              ))}
            </ul>
            <form className="playlist-search" onSubmit={searchMedia}>
              <h2>メディアを追加</h2>
              <div><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="動画・音声のタイトルを検索" />
                <button type="submit" disabled={loading}>{loading ? '検索中...' : '検索'}</button></div>
            </form>
            <div className="playlist-search-results">
              {results.map((item) => {
                const exists = playlist.items.some((entry) => entry.id === item.id && entry.type === item.type)
                return <div key={item.type + item.id}>
                  {item.thumbnail && <img src={item.thumbnail} alt="" />}
                  <span><small>{item.type === 'audio' ? '音声' : '動画'}</small>{item.filetitle}</span>
                  <button disabled={exists} onClick={() => addMedia(item)}>{exists ? '追加済み' : '追加'}</button>
                </div>
              })}
            </div>
          </>}
        </section>
      </div>
    </div>
  )
}
