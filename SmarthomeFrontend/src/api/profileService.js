import { get } from './apiClient.js'

// Backend (ProfileEndpoints): gegevens van de ingelogde gebruiker
export const fetchProfile = () => get('/profile')

// Backend (ProfileEndpoints): eigen gegevens opslaan. Geeft het nieuwe profiel terug.
export async function updateProfile(gegevens) {
  const res = await fetch('/api/profile', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(gegevens),
  })
  if (res.status === 400) throw new Error(await problemText(res))
  if (res.status === 401) throw new Error('Je bent niet ingelogd.')
  if (!res.ok) throw new Error('Opslaan is mislukt. Probeer het later opnieuw.')
  return res.json()
}

// Bij 400 stuurt de backend een ValidationProblem: { errors: { profiel: ['...'] } }.
async function problemText(res) {
  const body = await res.json().catch(() => null)
  const messages = Object.values(body?.errors ?? {}).flat()
  return messages.length ? messages.join(' ') : 'Controleer de ingevulde gegevens.'
}
