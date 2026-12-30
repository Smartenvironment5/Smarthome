import { useState } from 'react'
import Navbar, { AccountTopbar } from './Navbar.jsx'
import CreateAccount from './CreateAccount.jsx'
import UserRoles from './UserRoles.jsx'
import SensorDashboard from './SensorDashboard.jsx'
import DashboardPage from '../pages/DashboardPage.jsx'
import ProfilePage from '../pages/ProfilePage.jsx'
import { timeOf } from '../utils/formatters.js'

function deviceIdFromRoom(room) {
  if (!room?.apiLink) return null
  try {
    const parts = new URL(room.apiLink).pathname.split('/').filter(Boolean)
    const idx = parts.indexOf('devices')
    return idx !== -1 && parts[idx + 1] ? parts[idx + 1] : (parts.at(-1) ?? null)
  } catch {
    return null
  }
}

export default function MainLayout({
  devices = [],
  rooms = [],
  onRoomsChanged,
  loading,
  error,
  onRetry,
  isAdmin,
  onLogout,
}) {
  const [view, setView] = useState('overview')
  const [menu, setMenu] = useState(false)

  const selectedRoom = rooms.find((r) => r.id === view)
  const room = selectedRoom
    ? devices.find((d) => d.deviceId === deviceIdFromRoom(selectedRoom))
    : null

  const userDeviceIds = new Set(rooms.map(deviceIdFromRoom).filter(Boolean))
  const userDevices = devices.filter((d) => userDeviceIds.has(d.deviceId))

  const openByDeviceId = (deviceId) => {
    const match = rooms.find((r) => deviceIdFromRoom(r) === deviceId)
    if (match) setView(match.id)
  }

  const isAccount = isAdmin && view === 'account'
  const isUsers = isAdmin && view === 'users'
  const lastTs = userDevices.map((d) => d.timestamp).sort().at(-1)
  const isProfile = view === 'profile'

  const nav = [{ id: 'overview', icon: 'dashboard', label: 'Overzicht' }].concat(
    rooms.map((r) => ({ id: r.id, icon: 'sensors', label: r.name })),
  )

  nav.push({ id: 'profile', icon: 'account_circle', label: 'Mijn profiel' })

  const go = (id) => {
    setView(id)
    setMenu(false)
  }

  let crumb = `Alle kamers${lastTs ? ` · laatst bijgewerkt ${timeOf(lastTs)}` : ''}`
  let title = 'Overzicht'

  if (selectedRoom) [crumb, title] = [`Overzicht / ${selectedRoom.name}`, selectedRoom.name]
  if (isProfile) [crumb, title] = ['Account', 'Mijn profiel']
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

        {isProfile ? (
          <ProfilePage onRoomsChanged={onRoomsChanged} />
        ) : isAccount ? (
          <CreateAccount />
        ) : isUsers ? (
          <UserRoles />
        ) : selectedRoom && !room ? (
          <div className="card placeholder-card">
            <div className="placeholder-title">Sensordata niet beschikbaar</div>
            <p className="muted small">
              Er zijn momenteel geen metingen beschikbaar voor deze kamer.
            </p>
          </div>
        ) : error ? (
          <div className="card placeholder-card error-state" role="alert">
            <div className="icon-box error-box">
              <span className="ms" aria-hidden="true">cloud_off</span>
            </div>
            <div className="placeholder-title">Sensordata niet beschikbaar</div>
            <p className="placeholder-text">{error}</p>
            <p className="muted small">Om foute beslissingen te voorkomen worden er geen verouderde of ongeldige metingen getoond.</p>
            {onRetry && (
              <button type="button" className="btn-retry" onClick={onRetry}>
                <span className="ms" aria-hidden="true">refresh</span>
                Opnieuw proberen
              </button>
            )}
          </div>
        ) : loading && devices.length === 0 ? (
          <div className="card placeholder-card">
            <div className="icon-box">
              <span className="ms" aria-hidden="true">sensors</span>
            </div>
            <div className="placeholder-title">Sensordata ophalen…</div>
            <p className="muted small">Even geduld, de actuele metingen worden geladen.</p>
          </div>
        ) : devices.length === 0 ? (
          <div className="card placeholder-card">
            <div className="icon-box">
              <span className="ms" aria-hidden="true">sensors_off</span>
            </div>
            <div className="placeholder-title">Geen sensordata beschikbaar</div>
            <p className="muted small">De API heeft op dit moment nog geen geldige metingen aangeleverd.</p>
            {onRetry && (
              <button type="button" className="btn-retry" onClick={onRetry}>
                <span className="ms" aria-hidden="true">refresh</span>
                Opnieuw proberen
              </button>
            )}
          </div>
        ) : room ? (
          <DashboardPage key={room.deviceId} latest={room} />
        ) : (
          <SensorDashboard devices={userDevices} open={openByDeviceId} />
        )}
      </main>
    </div>
  )
}
