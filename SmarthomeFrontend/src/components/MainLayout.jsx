import { useState } from 'react'
import Navbar, { AccountTopbar } from './Navbar.jsx'
import CreateAccount from './CreateAccount.jsx'
import SensorDashboard from './SensorDashboard.jsx'
import DashboardPage from '../pages/DashboardPage.jsx'
import ProfilePage from '../pages/ProfilePage.jsx'
import { timeOf } from '../utils/formatters.js'

export default function MainLayout({ devices, error, isAdmin, onLogout }) {
  const [view, setView] = useState('overview') // 'overview', 'account' of een deviceId
  const [menu, setMenu] = useState(false)
  const room = devices.find((d) => d.deviceId === view)
  const isAccount = isAdmin && view === 'account'
  const lastTs = devices.map((d) => d.timestamp).sort().at(-1)
  const isProfile = view === 'profile'

  const nav = [{ id: 'overview', icon: 'dashboard', label: 'Overzicht' }].concat(
    devices.map((d) => ({ id: d.deviceId, icon: 'sensors', label: d.deviceName })),
  )
  nav.push({ id: 'profile', icon: 'account_circle', label: 'Mijn profiel' }) // onderaan in de zijbalk
  const go = (id) => {
    setView(id)
    setMenu(false)
  }

  let crumb = `Alle kamers${lastTs ? ` · laatst bijgewerkt ${timeOf(lastTs)}` : ''}`
  let title = 'Overzicht'
  if (room) [crumb, title] = [`Overzicht / ${room.deviceName}`, room.deviceName]
  if (isProfile) [crumb, title] = ['Account', 'Mijn profiel']
  if (isAccount) [crumb, title] = ['Beheer', 'Account aanmaken']

  return (
    <div className="app">
      <Navbar nav={nav} activeId={view} onSelect={go} />

      <main className="main">
        <AccountTopbar
          crumb={crumb}
          title={title}
          menuOpen={menu}
          onToggleMenu={() => setMenu(!menu)}
          isAdmin={isAdmin}
          onSelectAccount={() => go('account')}
          onLogout={onLogout}
        />

        {isProfile ? (
          <ProfilePage />
        ) : isAccount ? (
          <CreateAccount />
        ) : (
          <>
            {error && <div className="card error-card" role="alert">{error}</div>}
            {!error && devices.length === 0 && <div className="card muted">Nog geen sensordata ontvangen van de backend.</div>}
            {room ? <DashboardPage key={room.deviceId} latest={room} /> : <SensorDashboard devices={devices} open={setView} />}
          </>
        )}
      </main>
    </div>
  )
}
