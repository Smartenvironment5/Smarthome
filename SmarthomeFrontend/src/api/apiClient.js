export async function get(path) {
  let res
  try {
    res = await fetch(`/api${path}`, {
      credentials: 'include',
    })
  } catch {
    throw new Error('API is niet bereikbaar. Controleer of de backend draait.')
  }

  if (res.status === 401) throw new Error('Niet ingelogd (401). Log eerst in.')
  if (res.status === 403) throw new Error('Geen toegang (403) met jouw huidige rol.')
  if (res.status === 404) throw new Error('Gegevens niet gevonden op de server (404).')
  if (res.status >= 500) throw new Error(`Serverfout (${res.status}). De gegevens konden niet worden opgehaald.`)
  if (!res.ok) throw new Error(`Backend gaf onverwachte status ${res.status}.`)

  try {
    return await res.json()
  } catch {
    throw new Error('Ongeldig antwoord ontvangen van de API.')
  }
}