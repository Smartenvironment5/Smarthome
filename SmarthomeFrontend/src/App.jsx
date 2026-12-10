import { useCallback, useEffect, useState } from 'react'
import LandingPage from './pages/LandingPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import MainLayout from './components/MainLayout.jsx'
import { POLL_MS, fetchLatest } from './api/sensorService.js'
import { fetchCurrentUser, logout } from './api/authService.js'

export default function App() {
  const [screen, setScreen] = useState('landing') // landing | login | forgot | app
  const [user, setUser] = useState(null) // { email, roles } uit de login-response
  const [devices, setDevices] = useState([]) // laatste meting per meetpunt
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    fetchCurrentUser().then((me) => {
      if (!cancelled && me?.email) {
        setUser(me)
        setScreen('app')
      }
    })
    return () => {
      cancelled = true
    }
  }, [])

  const loadDevices = useCallback(async () => {
    try {
      const list = await fetchLatest()
      setError('')
      setDevices(list.toSorted((a, b) => a.deviceId.localeCompare(b.deviceId)))
    } catch (err) {
      setDevices([])
      setError(err.message || 'Backend niet bereikbaar. Controleer of de API draait en probeer het opnieuw.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (screen !== 'app') return
    setLoading(true)
    loadDevices()
    const id = setInterval(loadDevices, POLL_MS)
    return () => clearInterval(id)
  }, [screen, loadDevices])

  if (screen === 'landing') {
    return <LandingPage onLogin={() => setScreen('login')} />
  }

  if (screen === 'app') {
    return (
      <MainLayout
        devices={devices}
        loading={loading}
        error={error}
        onRetry={loadDevices}
        isAdmin={user?.roles?.includes('Admin') ?? false}
        onLogout={async () => {
          await logout().catch(() => {})
          setUser(null)
          setDevices([])
          setError('')
          setScreen('login')
        }}
      />
    )
  }

  return (
    <LoginPage
      mode={screen}
      go={setScreen}
      onLoggedIn={(u) => {
        setUser(u)
        setScreen('app')
      }}
    />
  )
}