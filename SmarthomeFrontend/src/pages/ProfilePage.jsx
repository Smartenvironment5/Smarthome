import { useCallback, useEffect, useState } from 'react'
import { fetchProfile } from '../api/profileService.js'
import { createRoom, isValidUrl, testApi } from '../api/roomService.js'
import ProfileDetails from '../components/ProfileDetails.jsx'

// Rollen zoals de gebruiker ze kent
const ROLNAMEN = { Admin: 'Administrator', Parent: 'Ouder', Child: 'Kind' }

const EMPTY = { name: '', apiLink: '' }

// Profielpagina: eigen gegevens bekijken/aanpassen en (voor Ouder/Admin) API's koppelen
export default function ProfilePage({ onRoomsChanged }) {
  const [profiel, setProfiel] = useState(null) // null = nog niet geladen
  const [error, setError] = useState('')
  const [koppelen, setKoppelen] = useState(false) // formulier voor een nieuwe API open?
  const [form, setForm] = useState(EMPTY)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState('') // '' | 'testen' | 'opslaan'
  const [toast, setToast] = useState(null) // { type: 'ok' | 'error', text }
  const [apiStatus, setApiStatus] = useState({}) // { [link]: 'checking' | 'ok' | 'down' }

  const laden = useCallback(() => {
    fetchProfile()
      .then(setProfiel)
      .catch((err) => setError(err.message))
  }, [])

  useEffect(laden, [laden])

  // Controleer voor elke gekoppelde API of deze bereikbaar is
  const checkApi = useCallback(async (link) => {
    setApiStatus((prev) => ({ ...prev, [link]: 'checking' }))
    const ok = await testApi(link)
    setApiStatus((prev) => ({ ...prev, [link]: ok ? 'ok' : 'down' }))
  }, [])

  useEffect(() => {
    const links = profiel?.apiLinks ?? []
    if (links.length === 0) return
    let cancelled = false

    Promise.all(
      links.map(async (link) => {
        const ok = await testApi(link)
        return [link, ok ? 'ok' : 'down']
      }),
    ).then((entries) => {
      if (!cancelled) setApiStatus(Object.fromEntries(entries))
    })

    return () => {
      cancelled = true
    }
  }, [profiel?.apiLinks])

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
      onRoomsChanged?.()
    } catch (err) {
      setToast({ type: 'error', text: err.message })
    } finally {
      setBusy('')
    }
  }

  if (error) return <div className="card error-card" role="alert">{error}</div>
  if (!profiel) return <div className="card muted">Profiel laden…</div>

  // Ouder en Administrator mogen een API koppelen (backend: POST /rooms)
  const magKoppelen = profiel.roles.includes('Parent') || profiel.roles.includes('Admin')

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
      <ProfileDetails profiel={profiel} gegevens={gegevens} onSaved={setProfiel} />

      <div className="card room-card">
        <div className="room-head">
          <div className="room-name">
            <div className="icon-box"><span className="ms" aria-hidden="true">link</span></div>
            Gekoppelde API&apos;s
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
          profiel.apiLinks.map((link) => {
            const status = apiStatus[link] ?? 'checking'
            return (
              <div key={link} className="api-item">
                <div className="metric-row">
                  <span className="api-link">{link}</span>
                  {status === 'checking' && <span className="muted small">Controleren…</span>}
                  {status === 'ok' && <span className="api-badge ok">Bereikbaar</span>}
                  {status === 'down' && <span className="api-badge down">Niet bereikbaar</span>}
                </div>
                {status === 'down' && (
                  <div className="api-error-box" role="alert">
                    <span className="api-error-text">Deze API reageert momenteel niet.</span>
                    <button type="button" className="btn-retry" onClick={() => checkApi(link)}>
                      <span className="ms" aria-hidden="true">refresh</span>
                      Opnieuw proberen
                    </button>
                  </div>
                )}
              </div>
            )
          })
        )}
        {!magKoppelen && <p className="muted small">Alleen een ouder of administrator kan een API koppelen.</p>}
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
