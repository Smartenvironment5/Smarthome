import { get, send } from './apiClient.js'

// Backend (RoomEndpoints): een kamer is een naam + API-link van de ingelogde gebruiker.
export const fetchRooms = () => get('/rooms/list')

// Ouder of Admin mag een kamer/API toevoegen. Geeft { id, name, apiLink } terug.
export const createRoom = (name, apiLink) => send('POST', '/rooms', { name, apiLink })

// Geldige URL-structuur: http(s)://host... (lege string of iets anders = ongeldig)
export function isValidUrl(value) {
  try {
    const url = new URL(value.trim())
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.hostname !== ''
  } catch {
    return false
  }
}

// Test-call: kijkt of de API reageert. De browser mag het antwoord van een andere site
// meestal niet lezen (CORS), dus 'no-cors': we weten alleen óf er een antwoord komt.
// Geen antwoord binnen 8 seconden of een netwerkfout = API reageert niet.
export async function testApi(url) {
  try {
    await fetch(url.trim(), { mode: 'no-cors', cache: 'no-store', signal: AbortSignal.timeout(8000) })
    return true
  } catch {
    return false
  }
}
