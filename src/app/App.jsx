import { useState } from 'react'
import { BrowserRouter } from 'react-router-dom'
import AppRoutes from './routes.jsx'
import Header from '../components/layout/Header.jsx'
import Sidebar from '../components/layout/Sidebar.jsx'
import UniversalPlayer from '../features/player/components/UniversalPlayer.jsx'
import './App.css'

export default function App() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  return (
    <BrowserRouter basename="/react/MediaPlayer">
      <div className={sidebarCollapsed ? 'app-container sidebar-collapsed' : 'app-container'}>
        <Header />
        <Sidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed((current) => !current)} />
        {sidebarCollapsed && (
          <button
            type="button"
            className="sidebar-reopen-button"
            aria-label="サイドバーを開く"
            title="サイドバーを開く"
            onClick={() => setSidebarCollapsed(false)}
          >
            ☰
          </button>
        )}
        <UniversalPlayer />
        <main className="app-main">
          <AppRoutes />
        </main>
      </div>
    </BrowserRouter>
  )
}
