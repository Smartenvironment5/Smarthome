import { useCallback, useEffect, useState } from 'react'
import { createUser, fetchUsers } from '../api/userService.js'
import { ROLES } from '../utils/formatters.js'

const EMPTY = {
  username: '',
  email: '',
  password: '',
  birthDate: '',
  phoneNumber: '',
  address: '',
  role: 'Parent',
  parentId: '',
}

function validate(f) {
  const required = [f.username, f.email, f.password, f.birthDate, f.phoneNumber, f.address, f.role]
  if (required.some((v) => !v.trim())) return 'Vul alle velden in.'
  if (f.role === 'Child' && !f.parentId.trim()) return 'Kies een ouder om dit kind aan te koppelen.'
  if (!/^\S+@\S+\.\S+$/.test(f.email)) return 'Vul een geldig e-mailadres in.'
  if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(f.password))
    return 'Wachtwoord moet minimaal 8 tekens hebben, met een hoofdletter, kleine letter, cijfer en speciaal teken.'
  if (new Date(f.birthDate) > new Date()) return 'Geboortedatum kan niet in de toekomst liggen.'
  if (!/^[0-9+\-\s]{8,15}$/.test(f.phoneNumber)) return 'Vul een geldig telefoonnummer in.'
  return ''
}

export default function CreateAccount() {
  const [form, setForm] = useState(EMPTY)
  const [parents, setParents] = useState([])
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const [busy, setBusy] = useState(false)

  const loadParents = useCallback(() => {
    fetchUsers()
      .then((users) => setParents(users.filter((u) => u.role === 'Parent')))
      .catch(() => setParents([]))
  }, [])

  useEffect(() => {
    loadParents()
  }, [loadParents])

  const set = (key) => (e) => {
    const value = e.target.value
    setForm((prev) => ({
      ...prev,
      [key]: value,
      ...(key === 'role' && value !== 'Child' ? { parentId: '' } : {}),
    }))
  }

  async function submit(e) {
    e.preventDefault()
    setDone('')
    const msg = validate(form)
    if (msg) return setError(msg)
    setError('')
    setBusy(true)
    try {
      const payload = {
        ...form,
        parentId: form.role === 'Child' ? form.parentId : null,
      }
      const created = await createUser(payload)
      const roles = created.roles.map((r) => ROLES.find((x) => x.value === r)?.label ?? r).join(', ')
      setDone(`Account voor ${created.email} is aangemaakt (rol: ${roles}).`)
      setForm(EMPTY)
      loadParents()
    } catch (err) {
      setError(err instanceof TypeError ? 'Backend niet bereikbaar. Probeer het later opnieuw.' : err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card account-card" onSubmit={submit} noValidate>
      <div>
        <div className="chart-title">Nieuw account</div>
        <div className="muted small">Alleen een administrator kan accounts aanmaken. Gebruikers kunnen zich niet zelf registreren.</div>
      </div>

      <div className="form-grid">
        <label>Gebruikersnaam<input value={form.username} onChange={set('username')} autoComplete="off" /></label>
        <label>E-mailadres<input type="email" placeholder="naam@voorbeeld.nl" value={form.email} onChange={set('email')} autoComplete="off" /></label>
        <label>Tijdelijk wachtwoord<input type="password" placeholder="Bijv. Zomer2026!" value={form.password} onChange={set('password')} autoComplete="new-password" /></label>
        <label>Geboortedatum<input type="date" value={form.birthDate} onChange={set('birthDate')} /></label>
        <label>Telefoonnummer<input type="tel" placeholder="06 12345678" value={form.phoneNumber} onChange={set('phoneNumber')} /></label>
        <label>Adres<input placeholder="Straat 1, 1234 AB Plaats" value={form.address} onChange={set('address')} /></label>
        <label>Rol
          <select value={form.role} onChange={set('role')}>
            {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </label>

        {form.role === 'Child' && (
          <label>Gekoppelde ouder
            <select value={form.parentId} onChange={set('parentId')}>
              <option value="">-- Kies een ouder --</option>
              {parents.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.userName} ({p.email})
                </option>
              ))}
            </select>
            {parents.length === 0 && (
              <span className="muted small">Maak eerst een account met rol Ouder aan om een Kind te kunnen koppelen.</span>
            )}
          </label>
        )}
      </div>

      {error && <div className="error" role="alert">{error}</div>}
      {done && (
        <div className="notice-ok">
          <span className="ms" aria-hidden="true">check_circle</span>
          <span>{done}</span>
        </div>
      )}
      <button className="btn-primary account-btn" disabled={busy}>{busy ? 'Bezig…' : 'Account aanmaken'}</button>
    </form>
  )
}