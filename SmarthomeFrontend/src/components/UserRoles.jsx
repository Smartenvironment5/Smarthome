import { useCallback, useEffect, useState } from 'react'
import { changeRole, deleteUser, fetchUsers } from '../api/userService.js'
import { ROLES } from '../utils/formatters.js'
import UserDetails from './UserDetails.jsx'

// Admin ziet alle gebruikers: rol wisselen, ouder koppelen bij een kind, gegevens beheren en accounts verwijderen.
export default function UserRoles() {
  const [users, setUsers] = useState(null) // null = laden
  const [pendingChild, setPendingChild] = useState(null) // { userId, parentId } bij wissel naar Kind
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const [selected, setSelected] = useState(null) // id van de gebruiker in het beheer-scherm
  const [teVerwijderen, setTeVerwijderen] = useState(null) // gebruiker in de bevestigings-modal
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    fetchUsers()
      .then(setUsers)
      .catch((err) => setError(err.message))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const parents = (users ?? []).filter((u) => u.role === 'Parent')

  async function selectRole(user, role) {
    setError('')
    setDone('')

    if (role === 'Child' && user.role !== 'Child') {
      const beschikbareOuders = parents.filter((p) => p.id !== user.id)
      if (beschikbareOuders.length === 0) {
        setError('Er is geen ouder beschikbaar om dit kind aan te koppelen.')
        return
      }
      setPendingChild({ userId: user.id, parentId: beschikbareOuders[0].id })
      return
    }

    setPendingChild(null)
    try {
      await changeRole(user.id, role)
      setDone(`Rol van ${user.email} is nu ${ROLES.find((r) => r.value === role).label}.`)
    } catch (err) {
      setError(err.message)
    }
    load() // altijd opnieuw ophalen, zodat de dropdown de echte rol toont
  }

  async function saveParent(user, parentId) {
    setError('')
    setDone('')
    if (!parentId) {
      setError('Kies een ouder om dit kind aan te koppelen.')
      return
    }
    try {
      await changeRole(user.id, 'Child', parentId)
      const ouder = parents.find((p) => p.id === parentId)
      setDone(`${user.email} is nu Kind en gekoppeld aan ouder ${ouder?.userName ?? ''}.`)
      setPendingChild(null)
    } catch (err) {
      setError(err.message)
    }
    load()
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
        <div className="muted small">Alleen een administrator kan rollen aanpassen. Een kind is altijd gekoppeld aan een ouder.</div>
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
            <tr>
              <th>Gebruikersnaam</th>
              <th>E-mailadres</th>
              <th>Rol</th>
              <th>Gekoppelde ouder</th>
              <th>Acties</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const isPending = pendingChild?.userId === u.id
              const beschikbareOuders = parents.filter((p) => p.id !== u.id)
              return (
                <tr key={u.id}>
                  <td>
                    <button type="button" className="link-plain user-link" onClick={() => openen(u.id)}>
                      {u.userName}
                    </button>
                  </td>
                  <td>{u.email}</td>
                  <td>
                    <select
                      aria-label={`Rol van ${u.email}`}
                      value={isPending ? 'Child' : u.role}
                      onChange={(e) => selectRole(u, e.target.value)}
                    >
                      {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                    </select>
                  </td>
                  <td>
                    {isPending ? (
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <select
                          aria-label={`Ouder kiezen voor ${u.email}`}
                          value={pendingChild.parentId}
                          onChange={(e) => setPendingChild({ userId: u.id, parentId: e.target.value })}
                        >
                          {beschikbareOuders.map((p) => (
                            <option key={p.id} value={p.id}>{p.userName}</option>
                          ))}
                        </select>
                        <button type="button" className="btn-dark" onClick={() => saveParent(u, pendingChild.parentId)}>
                          Opslaan
                        </button>
                        <button type="button" className="btn-ghost" onClick={() => setPendingChild(null)}>
                          Annuleren
                        </button>
                      </div>
                    ) : u.role === 'Child' ? (
                      <select
                        aria-label={`Gekoppelde ouder van ${u.email}`}
                        value={u.parentId ?? ''}
                        onChange={(e) => saveParent(u, e.target.value)}
                      >
                        <option value="">-- Kies ouder --</option>
                        {beschikbareOuders.map((p) => (
                          <option key={p.id} value={p.id}>{p.userName}</option>
                        ))}
                      </select>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                  <td>
                    <button type="button" className="btn-danger" onClick={() => setTeVerwijderen(u)}>
                      <span className="ms" aria-hidden="true">delete</span>Verwijderen
                    </button>
                  </td>
                </tr>
              )
            })}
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