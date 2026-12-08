import { useEffect, useState } from 'react'
import LandingPage from './pages/LandingPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import MainLayout from './components/MainLayout.jsx'
import { POLL_MS, fetchLatest } from './api/sensorService.js'
import { fetchCurrentUser, logoutUser } from './api/userService.js'

export default function App() {
  const [screen, setScreen] = useState('landing') // landing | login | forgot | app
  const [user, setUser] = useState(null)
  const [devices, setDevices] = useState([]) // laatste meting per meetpunt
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

  useEffect(() => {
    if (screen !== 'app') return
    let stop = false

    async function load() {
      try {
        const list = await fetchLatest()
        if (stop) return
        setError('')
        setDevices(list.toSorted((a, b) => a.deviceId.localeCompare(b.deviceId)))
      } catch (err) {
        if (!stop) {
          setError(err.message || 'Backend niet bereikbaar. Controleer of de API draait en probeer het opnieuw.')
        }
      }
    }

    load()
    const id = setInterval(load, POLL_MS)
    return () => {
      stop = true
      clearInterval(id)
    }
  }, [screen])

  if (screen === 'landing') {
    return <LandingPage onLogin={() => setScreen('login')} />
  }

  const isAdmin = Boolean(user?.roles?.includes('Admin'))

  if (screen === 'app') {
    return (
      <MainLayout
        devices={devices}
        error={error}
        isAdmin={isAdmin}
        onLogout={async () => {
          await logoutUser()
          setUser(null)
          setDevices([])
          setScreen('login')
        }}
      />
    )
  }

  return (
    <LoginPage
      mode={screen}
      go={setScreen}
      onLoggedIn={(loggedInUser) => {
        setUser(loggedInUser)
        setScreen('app')
      }}
    />
  )
}
