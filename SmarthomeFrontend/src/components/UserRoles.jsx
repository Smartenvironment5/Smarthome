import { useEffect, useState } from 'react'
import { changeRole, fetchUsers } from '../api/userService.js'
import { ROLES } from '../utils/formatters.js'

// US-17: admin ziet alle gebruikers en kan per gebruiker de rol wisselen.
export default function UserRoles() {
  const [users, setUsers] = useState(null) // null = laden
  const [error, setError] = useState('')
  const [done, setDone] = useState('')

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

  return (
    <div className="card account-card">
      <div>
        <div className="chart-title">Gebruikers en rollen</div>
        <div className="muted small">Alleen een administrator kan rollen aanpassen. Er blijft altijd minimaal één administrator.</div>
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
            <tr><th>Gebruikersnaam</th><th>E-mailadres</th><th>Rol</th></tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.userName}</td>
                <td>{u.email}</td>
                <td>
                  <select aria-label={`Rol van ${u.email}`} value={u.role} onChange={(e) => select(u, e.target.value)}>
                    {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
