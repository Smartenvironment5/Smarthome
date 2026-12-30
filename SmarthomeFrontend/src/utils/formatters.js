
export const METRICS = {
  temperature: { label: 'Temperatuur', icon: 'device_thermostat', unit: '°C', lo: 18, hi: 24, min: 16, max: 26, dec: 1, range: [-30, 60] },
  humidity: { label: 'Luchtvochtigheid', icon: 'humidity_percentage', unit: '%', lo: 40, hi: 60, min: 20, max: 80, dec: 0, range: [0, 100] },
  pressure: { label: 'Luchtdruk', icon: 'speed', unit: 'hPa', lo: 990, hi: 1030, min: 980, max: 1040, dec: 0, range: [900, 1100] },
}

export const STATUS = {
  ok: { text: 'Normaal', icon: 'check_circle', cls: 'ok' },
  high: { text: 'Te hoog', icon: 'arrow_upward', cls: 'high' },
  low: { text: 'Te laag', icon: 'arrow_downward', cls: 'low' },
  invalid: { text: 'Ongeldig', icon: 'error', cls: 'invalid' },
}

export const fmt = (v, dec) => v.toFixed(dec).replace('.', ',')
export const isValid = (key, v) => v >= METRICS[key].range[0] && v <= METRICS[key].range[1]
export const statusOf = (key, v) =>
  !isValid(key, v) ? 'invalid' : v > METRICS[key].hi ? 'high' : v < METRICS[key].lo ? 'low' : 'ok'

// Als alle andere metingen van dezelfde sensor stuk zijn (bijv. Meetpunt 01), is ook deze waarde ongeldig
export const isMetricValid = (key, reading) => {
  if (!isValid(key, reading[key])) return false
  const others = Object.keys(METRICS).filter((k) => k !== key)
  return !others.every((k) => !isValid(k, reading[k]))
}

export const statusOfReading = (key, reading) =>
  !isMetricValid(key, reading) ? 'invalid' : statusOf(key, reading[key])

export const timeOf = (ts) =>
  new Date(ts).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam' })

// Rollen uit het analysedossier (van laag naar hoog); value = rolnaam in de backend (AppRoles).
export const ROLES = [
  { value: 'Child', label: 'Kind' },
  { value: 'Parent', label: 'Ouder' },
  { value: 'Admin', label: 'Administrator' },
]
