// POST/PUT/DELETE met een JSON-body. Geeft de JSON terug, of null als er geen body is.
export async function send(method, path, body) {
  let res
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new Error('API is niet bereikbaar. Controleer of de backend draait.')
  }

  if (res.status === 400) throw new Error(await problemText(res))
  if (res.status === 401) throw new Error('Niet ingelogd (401). Log eerst in.')
  if (res.status === 403) throw new Error('Geen toegang (403) met jouw huidige rol.')
  if (res.status === 404) throw new Error('Gegevens niet gevonden op de server (404).')
  if (res.status === 503) throw new Error('De gekoppelde API is tijdelijk niet bereikbaar. Probeer het opnieuw.')
  if (res.status >= 500) throw new Error(`Serverfout (${res.status}). Probeer het later opnieuw.`)
  if (!res.ok) throw new Error(`Backend gaf onverwachte status ${res.status}.`)

  const text = await res.text()
  return text ? JSON.parse(text) : null
}

// Bij 400 stuurt de backend een ValidationProblem: { errors: { veld: ['...'] } }.
async function problemText(res) {
  const body = await res.json().catch(() => null)
  const messages = Object.values(body?.errors ?? {}).flat()
  return messages.length ? messages.join(' ') : 'Controleer de ingevulde gegevens.'
}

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
  if (res.status === 503) throw new Error('De gekoppelde API is tijdelijk niet bereikbaar. Probeer het opnieuw.')
  if (res.status >= 500) throw new Error(`Serverfout (${res.status}). De gegevens konden niet worden opgehaald.`)
  if (!res.ok) throw new Error(`Backend gaf onverwachte status ${res.status}.`)

  try {
    return await res.json()
  } catch {
    throw new Error('Ongeldig antwoord ontvangen van de API.')
  }
}