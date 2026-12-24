import { useCallback, useEffect, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { mediaApi } from '../../services/api/mediaApi.js'
import './Sidebar.css'

export default function Sidebar({ collapsed = false, onToggle }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [playlists, setPlaylists] = useState([])
  const [loading, setLoading] = useState(true)

  const loadPlaylists = useCallback(async () => {
    try {
      setPlaylists(await mediaApi.getPlaylists())
    } catch (error) {
      console.error('プレイリスト一覧を取得できませんでした:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadPlaylists()
  }, [loadPlaylists, location.pathname])

  useEffect(() => {
    window.addEventListener('media-playlists-updated', loadPlaylists)
    return () => window.removeEventListener('media-playlists-updated', loadPlaylists)
  }, [loadPlaylists])

  return (
    <aside className={collapsed ? 'app-sidebar is-collapsed' : 'app-sidebar'}>
      <div className="sidebar-topbar">
        <span className="sidebar-brand">メニュー</span>
        <button
          type="button"
          className="sidebar-toggle-button"
          aria-label="サイドバーを閉じる"
          title="サイドバーを閉じる"
          onClick={onToggle}
        >
          ‹
        </button>
      </div>
      <nav className="sidebar-primary-nav" aria-label="メインメニュー">
        <NavLink to="/" end className={({ isActive }) => isActive ? 'sidebar-link active' : 'sidebar-link'}>
          <span className="sidebar-icon">⌂</span><span>ホーム</span>
        </NavLink>
        <NavLink to="/playlists" className={({ isActive }) => isActive ? 'sidebar-link active' : 'sidebar-link'}>
          <span className="sidebar-icon">▤</span><span>プレイリスト</span>
        </NavLink>
      </nav>

      <div className="sidebar-divider" />
      <div className="sidebar-section-heading">
        <h2>マイプレイリスト</h2>
        <button type="button" title="プレイリストを作成" onClick={() => navigate('/playlists')}>
          ＋
        </button>
      </div>

      <div className="sidebar-playlist-list">
        {loading && <p className="sidebar-muted">読み込み中...</p>}
        {!loading && playlists.length === 0 && (
          <p className="sidebar-muted">プレイリストはありません</p>
        )}
        {playlists.map((playlist) => (
          <NavLink
            key={playlist.id}
            to={`/playlists/${playlist.id}`}
            className={({ isActive }) => isActive ? 'sidebar-playlist-link active' : 'sidebar-playlist-link'}
            title={playlist.name}
          >
            <span className="sidebar-playlist-icon">♫</span>
            <span className="sidebar-playlist-name">{playlist.name}</span>
            <span className="sidebar-playlist-count">{playlist.item_count ?? 0}</span>
          </NavLink>
        ))}
      </div>
    </aside>
  )
}
