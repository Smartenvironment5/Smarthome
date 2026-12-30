import { useState } from 'react'
import { updateProfile } from '../api/profileService.js'

// Controle van de invulvelden; geeft een foutmelding terug, of '' als alles klopt
function validate(f) {
  if (Object.values(f).some((v) => !v.trim())) return 'Vul alle velden in.'
  if (!/^\S+@\S+\.\S+$/.test(f.email)) return 'Vul een geldig e-mailadres in.'
  if (new Date(f.birthDate) > new Date()) return 'Geboortedatum kan niet in de toekomst liggen.'
  if (!/^[0-9+\-\s]{8,15}$/.test(f.phoneNumber)) return 'Vul een geldig telefoonnummer in.'
  return ''
}

// Kaart "Mijn gegevens": eerst bekijken, met "Aanpassen" kun je de gegevens wijzigen.
// De admin gebruikt dezelfde kaart voor een ander account (met een eigen titel en save-functie).
export default function ProfileDetails({ profiel, gegevens, onSaved, titel = 'Mijn gegevens', save = updateProfile }) {
  const [bewerken, setBewerken] = useState(false)
  const [form, setForm] = useState(null)
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  // Formulier openen met de huidige gegevens erin
  function start() {
    setForm({
      userName: profiel.userName,
      email: profiel.email,
      phoneNumber: profiel.phoneNumber ?? '',
      birthDate: profiel.birthDate,
      address: profiel.address,
    })
    setError('')
    setDone('')
    setBewerken(true)
  }

  async function opslaan(e) {
    e.preventDefault()
    const msg = validate(form)
    if (msg) return setError(msg)
    setError('')
    setBusy(true)
    try {
      onSaved(await save(form))
      setDone('De gegevens zijn opgeslagen.')
      setBewerken(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="card room-card">
      <div className="room-head">
        <div className="room-name">
          <div className="icon-box"><span className="ms" aria-hidden="true">person</span></div>
          {titel}
        </div>
        {!bewerken && (
          <button type="button" className="link-btn" onClick={start}>
            <span className="ms" aria-hidden="true">edit</span>Aanpassen
          </button>
        )}
      </div>

      {bewerken ? (
        <form onSubmit={opslaan} noValidate className="stack">
          <div className="form-grid">
            <label>Gebruikersnaam<input value={form.userName} onChange={set('userName')} autoComplete="off" /></label>
            <label>E-mailadres<input type="email" value={form.email} onChange={set('email')} autoComplete="off" /></label>
            <label>Telefoonnummer<input type="tel" placeholder="06 12345678" value={form.phoneNumber} onChange={set('phoneNumber')} /></label>
            <label>Geboortedatum<input type="date" value={form.birthDate} onChange={set('birthDate')} /></label>
            <label>Adres<input placeholder="Straat 1, 1234 AB Plaats" value={form.address} onChange={set('address')} /></label>
          </div>
          {error && <div className="error" role="alert">{error}</div>}
          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <button className="btn-dark account-btn" disabled={busy}>{busy ? 'Opslaan…' : 'Opslaan'}</button>
            <button type="button" className="link-btn" onClick={() => setBewerken(false)} disabled={busy}>Annuleren</button>
          </div>
        </form>
      ) : (
        gegevens.map(([label, waarde]) => (
          <div key={label} className="metric-row">
            <span className="muted">{label}</span>
            <b>{waarde}</b>
          </div>
        ))
      )}

      {done && (
        <div className="notice-ok" role="status">
          <span className="ms" aria-hidden="true">check_circle</span>
          <span>{done}</span>
        </div>
      )}
    </div>
  )
}
