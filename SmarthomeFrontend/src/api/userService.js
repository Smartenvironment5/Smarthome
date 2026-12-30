import { get, send } from './apiClient.js'

// Backend (AuthEndpoints): alleen een ingelogde Admin mag accounts aanmaken.
// Geeft bij succes { email, roles } terug.
export async function createUser(user) {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(user),
  })
  if (res.status === 401) throw new Error('Je bent niet ingelogd.')
  if (res.status === 403) throw new Error('Alleen een administrator mag accounts aanmaken.')
  if (res.status === 400) throw new Error(await problemText(res))
  if (!res.ok) throw new Error('Account aanmaken is mislukt. Probeer het later opnieuw.')
  return res.json()
}

// Backend (UserEndpoints): alleen een Admin. Geeft [{ id, userName, email, role, parentId, parentUserName }] terug.
export const fetchUsers = () => get('/users')

export async function changeRole(id, role, parentId = null) {
  const res = await fetch(`/api/users/${encodeURIComponent(id)}/role`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ role, parentId }),
  })
  if (res.status === 403) throw new Error('Alleen een administrator mag rollen aanpassen.')
  if (res.status === 400) throw new Error(await problemText(res))
  if (!res.ok) throw new Error('Rol aanpassen is mislukt. Probeer het later opnieuw.')
}

// Gegevens van één gebruiker, met zijn kamers/API's. Het wachtwoord stuurt de backend nooit mee.
export const fetchUserDetails = (id) => get(`/users/${encodeURIComponent(id)}`)

// Persoonsgegevens van een andere gebruiker opslaan. Geeft de nieuwe gegevens terug.
export const updateUser = (id, gegevens) => send('PUT', `/users/${encodeURIComponent(id)}`, gegevens)

// Naam en API-link van een kamer van een andere gebruiker aanpassen
export const updateUserRoom = (id, roomId, name, apiLink) =>
  send('PUT', `/users/${encodeURIComponent(id)}/rooms/${roomId}`, { name, apiLink })

// Account verwijderen. De kamers en API-koppelingen van dit account gaan mee.
export const deleteUser = (id) => send('DELETE', `/users/${encodeURIComponent(id)}`)

// Bij 400 stuurt de backend een ValidationProblem: { errors: { registratie: ['...'] } }.
async function problemText(res) {
  const body = await res.json().catch(() => null)
  const messages = Object.values(body?.errors ?? {}).flat()
  return messages.length ? messages.join(' ') : 'Controleer de ingevulde gegevens.'
}