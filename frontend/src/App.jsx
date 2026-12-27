import React from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { useLanguage } from './contexts/LanguageContext'
import LandingPage from './pages/LandingPage'
import SoftwarePage from './features/software/SoftwarePage'
import PhotographyPage from './pages/PhotographyPage'
import PhotoStory from './features/photography/PhotoStory'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import PageTransition from './components/PageTransition'
import Stage from './features/room/Stage'
import RoomHost from './features/room/RoomHost'

// The room's computer on a page of its own, for working on it.
const OsPage = import.meta.env.DEV ? React.lazy(() => import('./features/os/OsPage')) : null

function MainContent({ location }) {
  const currentLocation = location || useLocation()

  return (
    <Routes location={currentLocation}>
      <Route path="/" element={<LandingPage />} />
      <Route path="/software" element={<SoftwarePage />} />
      <Route path="/photography" element={<PhotographyPage />} />
      <Route path="/photography/:storyId" element={<PhotoStory />} />
    </Routes>
  )
}

function App() {
  const location = useLocation()
  const isDarkMode = location.pathname.startsWith('/software')
  const isStoryPage = /^\/photography\/.+/.test(location.pathname)

  // Apply dark theme immediately to prevent white flash
  React.useEffect(() => {
    document.body.className = isDarkMode ? 'dark-theme' : ''
  }, [isDarkMode])

  if (OsPage && location.pathname === '/os') return <React.Suspense fallback={null}><OsPage /></React.Suspense>

  return (
    <>
    <Stage
      className={`min-h-screen flex flex-col transition-colors duration-800 ${isDarkMode ? 'bg-ide-bg' : 'bg-transparent'}`}
      bar={!isStoryPage && <Navbar />}
    >
      <main className="flex-1">
        <PageTransition>
          <MainContent />
        </PageTransition>
      </main>
      <Footer />
    </Stage>
    <RoomHost />
    </>
  )
}

export default App
