import { useEffect, useState } from 'react'
import { fetchProfile } from '../api/profileService.js'

// Rollen zoals de gebruiker ze kent
const ROLNAMEN = { Admin: 'Administrator', Parent: 'Ouder', Child: 'Kind' }

// Profielpagina: de gebruiker ziet alleen zijn eigen gegevens
export default function ProfilePage() {
  const [profiel, setProfiel] = useState(null) // null = nog niet geladen
  const [error, setError] = useState('')

  useEffect(() => {
    fetchProfile()
      .then(setProfiel)
      .catch((err) => setError(err.message))
  }, [])

  if (error) return <div className="card error-card" role="alert">{error}</div>
  if (!profiel) return <div className="card muted">Profiel laden…</div>

  const gegevens = [
    ['Gebruikersnaam', profiel.userName],
    ['E-mailadres', profiel.email],
    ['Telefoonnummer', profiel.phoneNumber || '—'],
    ['Geboortedatum', new Date(profiel.birthDate).toLocaleDateString('nl-NL')],
    ['Adres', profiel.address],
    ['Rol', profiel.roles.map((r) => ROLNAMEN[r] ?? r).join(', ')],
  ]

  return (
    <div className="room-grid">
      <div className="card room-card">
        <div className="room-head">
          <div className="room-name">
            <div className="icon-box"><span className="ms" aria-hidden="true">person</span></div>
            Mijn gegevens
          </div>
        </div>
        {gegevens.map(([label, waarde]) => (
          <div key={label} className="metric-row">
            <span className="muted">{label}</span>
            <b>{waarde}</b>
          </div>
        ))}
      </div>

      <div className="card room-card">
        <div className="room-head">
          <div className="room-name">
            <div className="icon-box"><span className="ms" aria-hidden="true">link</span></div>
            Gekoppelde API's
          </div>
        </div>
        {profiel.apiLinks.length === 0 ? (
          <p className="muted">Nog geen API gekoppeld.</p>
        ) : (
          profiel.apiLinks.map((link) => (
            <div key={link} className="metric-row">
              <span>{link}</span>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
