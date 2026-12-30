import { useEffect, useState } from 'react'
import { isValidUrl } from '../api/roomService.js'
import { fetchUserDetails, updateUser, updateUserRoom } from '../api/userService.js'
import { ROLES } from '../utils/formatters.js'
import ProfileDetails from './ProfileDetails.jsx'

// Beheer-scherm voor de admin: persoonsgegevens en API-koppelingen van een andere gebruiker.
// De backend stuurt het wachtwoord nooit mee, dus het kan hier ook niet worden uitgelezen.
export default function UserDetails({ id, onBack }) {
  const [user, setUser] = useState(null) // null = laden
  const [error, setError] = useState('')
  const [kamer, setKamer] = useState(null) // kamer die wordt aangepast: { id, name, apiLink }
  const [kamerError, setKamerError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    fetchUserDetails(id)
      .then(setUser)
      .catch((err) => setError(err.message))
  }, [id])

  function kamerAanpassen(r) {
    setKamerError('')
    setKamer({ id: r.id, name: r.name, apiLink: r.apiLink ?? '' })
  }

  async function kamerOpslaan(e) {
    e.preventDefault()
    if (!kamer.name.trim()) return setKamerError('Vul een naam voor de kamer in.')
    if (!isValidUrl(kamer.apiLink))
      return setKamerError('Vul een geldige URL in, bijvoorbeeld https://api.voorbeeld.nl/sensoren.')
    setKamerError('')
    setBusy(true)
    try {
      const nieuw = await updateUserRoom(id, kamer.id, kamer.name.trim(), kamer.apiLink.trim())
      setUser({ ...user, rooms: user.rooms.map((r) => (r.id === nieuw.id ? nieuw : r)) })
      setKamer(null)
    } catch (err) {
      setKamerError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const terug = (
    <button type="button" className="link-btn" onClick={onBack}>
      <span className="ms" aria-hidden="true">arrow_back</span>Terug naar gebruikers
    </button>
  )

  if (error) return <div className="stack">{terug}<div className="card error-card" role="alert">{error}</div></div>
  if (!user) return <div className="card muted">Gegevens laden…</div>

  const gegevens = [
    ['Gebruikersnaam', user.userName],
    ['E-mailadres', user.email],
    ['Telefoonnummer', user.phoneNumber || '—'],
    ['Geboortedatum', new Date(user.birthDate).toLocaleDateString('nl-NL')],
    ['Adres', user.address],
    ['Rol', ROLES.find((r) => r.value === user.role)?.label ?? user.role],
    ['Wachtwoord', '•••••••• (afgeschermd)'], // vaste tekst, het echte wachtwoord komt nooit naar de frontend
  ]

  return (
    <div className="stack">
      {terug}
      <div className="room-grid">
        <ProfileDetails
          profiel={user}
          gegevens={gegevens}
          onSaved={setUser}
          titel={`Gegevens van ${user.userName}`}
          save={(form) => updateUser(id, form)}
        />

        <div className="card room-card">
          <div className="room-head">
            <div className="room-name">
              <div className="icon-box"><span className="ms" aria-hidden="true">link</span></div>
              Gekoppelde API&apos;s
            </div>
          </div>

          {user.rooms.length === 0 && <p className="muted">Deze gebruiker heeft nog geen API gekoppeld.</p>}

          {user.rooms.map((r) =>
            kamer?.id === r.id ? (
              <form key={r.id} className="api-form" onSubmit={kamerOpslaan} noValidate>
                <label>Naam van de kamer
                  <input value={kamer.name} onChange={(e) => setKamer({ ...kamer, name: e.target.value })} maxLength={100} />
                </label>
                <label>API-link / endpoint
                  <input
                    type="url"
                    value={kamer.apiLink}
                    onChange={(e) => setKamer({ ...kamer, apiLink: e.target.value })}
                    autoComplete="off"
                  />
                </label>
                {kamerError && <div className="error" role="alert">{kamerError}</div>}
                <div className="form-actions">
                  <button className="btn-dark" disabled={busy}>{busy ? 'Opslaan…' : 'Opslaan'}</button>
                  <button type="button" className="btn-ghost" onClick={() => setKamer(null)} disabled={busy}>Annuleren</button>
                </div>
              </form>
            ) : (
              <div key={r.id} className="metric-row">
                <span>
                  <b>{r.name}</b>
                  <span className="api-link muted small user-api">{r.apiLink || 'Geen API-link'}</span>
                </span>
                <button type="button" className="link-btn" onClick={() => kamerAanpassen(r)}>
                  <span className="ms" aria-hidden="true">edit</span>Aanpassen
                </button>
              </div>
            ),
          )}
        </div>
      </div>
    </div>
  )
}
