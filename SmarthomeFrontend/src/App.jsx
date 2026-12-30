import { useEffect, useState } from 'react'
import LandingPage from './pages/LandingPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import MainLayout from './components/MainLayout.jsx'
import { POLL_MS, fetchLatest } from './api/sensorService.js'
import { fetchCurrentUser, logout } from './api/authService.js'
import { fetchRooms } from './api/roomService.js'

export default function App() {
  const [screen, setScreen] = useState('landing') // landing | login | forgot | app
  const [user, setUser] = useState(null) // { email, roles } uit de login-response
  const [devices, setDevices] = useState([]) // laatste meting per meetpunt
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [poging, setPoging] = useState(0)
  const [rooms, setRooms] = useState([])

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

  useEffect(() => {
  if (screen !== 'app') return

  let cancelled = false

  fetchRooms()
    .then((list) => {
      if (!cancelled) setRooms(list)
    })
    .catch((err) => {
      console.error('Kamers ophalen mislukt:', err)
    })

  return () => {
    cancelled = true
  }
}, [screen])

  useEffect(() => {
    if (screen !== 'app') return
    let stop = false
    async function load() {
      try {
        const list = await fetchLatest()
        if (!stop) {
          setError('')
          setDevices(list.toSorted((a, b) => a.deviceId.localeCompare(b.deviceId)))
        }
      } catch (err) {
        if (!stop) {
          setDevices([])
          setError(err.message || 'Backend niet bereikbaar. Controleer of de API draait en probeer het opnieuw.')
        }
      } finally {
        if (!stop) setLoading(false)
      }
    }
    load()
    const id = setInterval(load, POLL_MS)
    return () => {
      stop = true
      clearInterval(id)
    }
  }, [screen, poging])

  if (screen === 'landing') {
    return <LandingPage onLogin={() => setScreen('login')} />
  }

  if (screen === 'app') {
    return (
      <MainLayout
        rooms={rooms}
        devices={devices}
        loading={loading}
        error={error}
        onRetry={() => setPoging((p) => p + 1)}
        isAdmin={user?.roles?.includes('Admin') ?? false}
        onLogout={async () => {
          await logout().catch(() => {})
          setUser(null)
          setDevices([])
          setLoading(true)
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