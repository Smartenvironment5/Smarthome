export async function createUser(form) {
  // Verwacht backend-endpoint; bestaat nog niet (zie Discord / backend-branch).
  const res = await fetch('/api/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(form),
  })
  if (res.status === 404 || res.status === 405) throw new Error('Account aanmaken kan nog niet: de backend heeft hier nog geen endpoint voor.')
  if (res.status === 409) throw new Error('Er bestaat al een account met dit e-mailadres.')
  if (res.status === 401 || res.status === 403) throw new Error('Alleen een administrator mag accounts aanmaken.')
  if (!res.ok) throw new Error('Account aanmaken is mislukt. Probeer het later opnieuw.')
  return res
}
