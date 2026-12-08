// Backend (AuthEndpoints): inloggen zet een cookie "Smarthome"; de browser stuurt die daarna zelf mee.
// Geeft bij succes { email, roles } terug.
export async function login(email, password) {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  if (res.status === 401) throw new Error('E-mail of wachtwoord klopt niet.')
  if (!res.ok) throw new Error('Inloggen is mislukt. Probeer het later opnieuw.')
  return res.json()
}

export async function logout() {
  await fetch('/api/auth/logout', { method: 'POST' })
}
