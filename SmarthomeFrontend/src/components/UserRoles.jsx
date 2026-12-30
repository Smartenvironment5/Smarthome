import { useEffect, useState } from 'react'
import { changeRole, deleteUser, fetchUsers } from '../api/userService.js'
import { ROLES } from '../utils/formatters.js'
import UserDetails from './UserDetails.jsx'

// Admin ziet alle gebruikers: rol wisselen, gegevens beheren en accounts verwijderen.
export default function UserRoles() {
  const [users, setUsers] = useState(null) // null = laden
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const [selected, setSelected] = useState(null) // id van de gebruiker in het beheer-scherm
  const [teVerwijderen, setTeVerwijderen] = useState(null) // gebruiker in de bevestigings-modal
  const [busy, setBusy] = useState(false)

  const load = () =>
    fetchUsers()
      .then(setUsers)
      .catch((err) => setError(err.message))

  useEffect(() => {
    load()
  }, [])

  async function select(user, role) {
    setError('')
    setDone('')
    try {
      await changeRole(user.id, role)
      setDone(`Rol van ${user.email} is nu ${ROLES.find((r) => r.value === role).label}.`)
    } catch (err) {
      setError(err.message)
    }
    load() // altijd opnieuw ophalen, zodat de dropdown de echte rol toont
  }

  function openen(id) {
    setError('')
    setDone('')
    setSelected(id)
  }

  // Pas na "Ja, verwijderen" in de modal gaat het verzoek naar de backend
  async function verwijderen() {
    setError('')
    setDone('')
    setBusy(true)
    try {
      await deleteUser(teVerwijderen.id)
      setDone(`Het account van ${teVerwijderen.email} is verwijderd.`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
      setTeVerwijderen(null)
    }
    load()
  }

  // Beheer-scherm van één gebruiker; bij "Terug" de lijst opnieuw ophalen
  if (selected) {
    return (
      <UserDetails
        id={selected}
        onBack={() => {
          setSelected(null)
          load()
        }}
      />
    )
  }

  return (
    <div className="card account-card">
      <div>
        <div className="chart-title">Gebruikers en rollen</div>
        <div className="muted small">Alleen een administrator kan rollen aanpassen. Er blijft altijd minimaal één administrator.</div>
        <div className="muted small">Klik op een gebruikersnaam om de gegevens te bekijken of aan te passen.</div>
      </div>

      {error && <div className="error" role="alert">{error}</div>}
      {done && (
        <div className="notice-ok">
          <span className="ms" aria-hidden="true">check_circle</span>
          <span>{done}</span>
        </div>
      )}

      {users === null ? (
        !error && <p className="muted">Gebruikers laden…</p>
      ) : (
        <table className="user-table">
          <thead>
            <tr><th>Gebruikersnaam</th><th>E-mailadres</th><th>Rol</th><th>Acties</th></tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>
                  <button type="button" className="link-plain user-link" onClick={() => openen(u.id)}>
                    {u.userName}
                  </button>
                </td>
                <td>{u.email}</td>
                <td>
                  <select aria-label={`Rol van ${u.email}`} value={u.role} onChange={(e) => select(u, e.target.value)}>
                    {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                  </select>
                </td>
                <td>
                  <button type="button" className="btn-danger" onClick={() => setTeVerwijderen(u)}>
                    <span className="ms" aria-hidden="true">delete</span>Verwijderen
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Bevestigings-modal, zodat een account niet per ongeluk wordt verwijderd */}
      {teVerwijderen && (
        <div className="modal-backdrop">
          <div
            className="card modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="verwijder-titel"
            onKeyDown={(e) => e.key === 'Escape' && !busy && setTeVerwijderen(null)}
          >
            <div id="verwijder-titel" className="chart-title">Account verwijderen?</div>
            <p>
              Weet je zeker dat je het account van <b>{teVerwijderen.userName}</b> ({teVerwijderen.email}) wilt
              verwijderen? De gekoppelde kamers en API&apos;s van dit account worden ook verwijderd. Dit kan niet
              ongedaan worden gemaakt.
            </p>
            <div className="form-actions">
              <button type="button" className="btn-ghost" onClick={() => setTeVerwijderen(null)} disabled={busy} autoFocus>
                Annuleren
              </button>
              <button type="button" className="btn-danger" onClick={verwijderen} disabled={busy}>
                {busy ? 'Verwijderen…' : 'Ja, verwijderen'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
