export async function get(path) {
  const res = await fetch(`/api${path}`, {
    credentials: 'include',
  })
  if (res.status === 401) throw new Error('Niet ingelogd (401). Log eerst in.')
  if (res.status === 403) throw new Error('Geen toegang (403) met jouw huidige rol.')
  if (!res.ok) throw new Error(`Backend gaf status ${res.status}`)
  return res.json()
}
