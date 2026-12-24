import { BrowserRouter } from 'react-router-dom'
import AppRoutes from './routes.jsx'
import Header from '../components/layout/Header.jsx'
import Sidebar from '../components/layout/Sidebar.jsx'
import UniversalPlayer from '../features/player/components/UniversalPlayer.jsx'
import './App.css'

export default function App() {
  return (
    <BrowserRouter basename="/react/MediaPlayer">
      <div className="app-container">
        <Header />
        <Sidebar />
        <UniversalPlayer />
        <main className="app-main">
          <AppRoutes />
        </main>
      </div>
    </BrowserRouter>
  )
}
