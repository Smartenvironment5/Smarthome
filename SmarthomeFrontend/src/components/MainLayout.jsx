import { useState } from 'react'
import Navbar, { AccountTopbar } from './Navbar.jsx'
import CreateAccount from './CreateAccount.jsx'
import UserRoles from './UserRoles.jsx'
import SensorDashboard from './SensorDashboard.jsx'
import DashboardPage from '../pages/DashboardPage.jsx'
import { timeOf } from '../utils/formatters.js'

export default function MainLayout({ devices, error, isAdmin, onLogout }) {
  const [view, setView] = useState('overview') // 'overview', 'account', 'users' of een deviceId
  const [menu, setMenu] = useState(false)
  const room = devices.find((d) => d.deviceId === view)
  const isAccount = isAdmin && view === 'account'
  const isUsers = isAdmin && view === 'users'
  const lastTs = devices.map((d) => d.timestamp).sort().at(-1)

  const nav = [{ id: 'overview', icon: 'dashboard', label: 'Overzicht' }].concat(
    devices.map((d) => ({ id: d.deviceId, icon: 'sensors', label: d.deviceName })),
  )
  const go = (id) => {
    setView(id)
    setMenu(false)
  }

  let crumb = `Alle kamers${lastTs ? ` · laatst bijgewerkt ${timeOf(lastTs)}` : ''}`
  let title = 'Overzicht'
  if (room) [crumb, title] = [`Overzicht / ${room.deviceName}`, room.deviceName]
  if (isAccount) [crumb, title] = ['Beheer', 'Account aanmaken']
  if (isUsers) [crumb, title] = ['Beheer', 'Gebruikers en rollen']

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
          onSelectUsers={() => go('users')}
          onLogout={onLogout}
        />

        {isAccount ? (
          <CreateAccount />
        ) : isUsers ? (
          <UserRoles />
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
