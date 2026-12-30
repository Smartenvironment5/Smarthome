import { useCallback, useEffect, useState } from 'react'
import { fetchProfile } from '../api/profileService.js'
import { createRoom, isValidUrl, testApi } from '../api/roomService.js'

// Rollen zoals de gebruiker ze kent
const ROLNAMEN = { Admin: 'Administrator', Parent: 'Ouder', Child: 'Kind' }

const EMPTY = { name: '', apiLink: '' }

// Profielpagina: de gebruiker ziet alleen zijn eigen gegevens
export default function ProfilePage() {
  const [profiel, setProfiel] = useState(null) // null = nog niet geladen
  const [error, setError] = useState('')
  const [koppelen, setKoppelen] = useState(false) // formulier voor een nieuwe API open?
  const [form, setForm] = useState(EMPTY)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState('') // '' | 'testen' | 'opslaan'
  const [toast, setToast] = useState(null) // { type: 'ok' | 'error', text }

  const laden = useCallback(() => {
    fetchProfile()
      .then(setProfiel)
      .catch((err) => setError(err.message))
  }, [])

  useEffect(laden, [laden])

  // Toast verdwijnt vanzelf na 5 seconden
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(null), 5000)
    return () => clearTimeout(id)
  }, [toast])

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  // Annuleren: input wissen en terug naar het profiel
  function annuleren() {
    setForm(EMPTY)
    setFormError('')
    setKoppelen(false)
  }

  async function opslaan(e) {
    e.preventDefault()
    if (!form.name.trim()) return setFormError('Vul een naam voor de kamer in.')
    if (!isValidUrl(form.apiLink))
      return setFormError('Vul een geldige URL in, bijvoorbeeld https://api.voorbeeld.nl/sensoren.')
    setFormError('')

    setBusy('testen')
    const reageert = await testApi(form.apiLink)
    if (!reageert) {
      setBusy('')
      setToast({ type: 'error', text: 'De API reageert niet. Controleer de link en probeer het opnieuw.' })
      return
    }

    setBusy('opslaan')
    try {
      await createRoom(form.name.trim(), form.apiLink.trim())
      setToast({ type: 'ok', text: `API voor "${form.name.trim()}" is gekoppeld.` })
      annuleren()
      laden()
    } catch (err) {
      setToast({ type: 'error', text: err.message })
    } finally {
      setBusy('')
    }
  }

  if (error) return <div className="card error-card" role="alert">{error}</div>
  if (!profiel) return <div className="card muted">Profiel laden…</div>

  // Alleen een Ouder mag een API koppelen (backend: POST /rooms)
  const magKoppelen = profiel.roles.includes('Parent', 'Administrator')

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
          {magKoppelen && !koppelen && (
            <button type="button" className="btn-retry" onClick={() => setKoppelen(true)}>
              <span className="ms" aria-hidden="true">add_link</span>
              API koppelen
            </button>
          )}
        </div>

        {koppelen && (
          <form className="api-form" onSubmit={opslaan} noValidate>
            <label>Naam van de kamer
              <input value={form.name} onChange={set('name')} placeholder="Bijv. Woonkamer" maxLength={100} autoFocus />
            </label>
            <label>API-link / endpoint
              <input
                type="url"
                value={form.apiLink}
                onChange={set('apiLink')}
                placeholder="https://api.voorbeeld.nl/sensoren"
                autoComplete="off"
              />
            </label>
            {formError && <div className="error" role="alert">{formError}</div>}
            <div className="form-actions">
              <button className="btn-dark" disabled={busy !== ''}>
                {busy === 'testen' ? 'API testen…' : busy === 'opslaan' ? 'Opslaan…' : 'Opslaan'}
              </button>
              <button type="button" className="btn-ghost" onClick={annuleren} disabled={busy !== ''}>
                Annuleren
              </button>
            </div>
          </form>
        )}

        {profiel.apiLinks.length === 0 ? (
          <p className="muted">Nog geen API gekoppeld.</p>
        ) : (
          profiel.apiLinks.map((link) => (
            <div key={link} className="metric-row">
              <span className="api-link">{link}</span>
            </div>
          ))
        )}
        {!magKoppelen && <p className="muted small">Alleen een ouder kan een API koppelen.</p>}
      </div>

      {toast && (
        <div className={`toast ${toast.type}`} role={toast.type === 'error' ? 'alert' : 'status'}>
          <span className="ms" aria-hidden="true">{toast.type === 'error' ? 'error' : 'check_circle'}</span>
          <span>{toast.text}</span>
          <button type="button" className="toast-close" onClick={() => setToast(null)} aria-label="Sluiten">
            <span className="ms" aria-hidden="true">close</span>
          </button>
        </div>
      )}
    </div>
  )
}
