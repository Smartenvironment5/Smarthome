import { get } from './apiClient.js'

export const POLL_MS = 30000

// Urban Sense-sensoren (via onze backend)
export const fetchLatest = async (refresh = false) => {
  const list = await get(refresh ? '/devices/latest?refresh=true' : '/devices/latest')
  if (!Array.isArray(list)) {
    throw new Error('Ongeldige sensordata ontvangen van de API.')
  }
  return list.filter((d) => d && typeof d.deviceId === 'string' && typeof d.deviceName === 'string')
}

export const fetchTelemetry = async (deviceId, refresh = false) => {
  const data = await get(`/devices/${encodeURIComponent(deviceId)}/telemetry${refresh ? '?refresh=true' : ''}`)
  if (!Array.isArray(data?.measurements)) {
    throw new Error('Ongeldige meetgeschiedenis ontvangen van de API.')
  }
  return data.measurements.toReversed()
}

// Buitenweer van nu (Open-Meteo, via onze backend)
export const fetchWeather = async () => {
  const data = await get('/weather')
  if (!data?.current || typeof data.current.temperature_2m !== 'number') {
    throw new Error('Ongeldige weerdata ontvangen van de API.')
  }
  return data
}

// Buitenweer van de afgelopen uren, in dezelfde vorm als de Urban Sense-metingen
export const fetchWeatherHistory = async () => {
  const w = (await get('/weather/history'))?.minutely_15
  if (
    !Array.isArray(w?.time) ||
    !Array.isArray(w?.temperature_2m) ||
    !Array.isArray(w?.relative_humidity_2m) ||
    !Array.isArray(w?.surface_pressure)
  ) {
    throw new Error('Ongeldige weerhistorie ontvangen van de API.')
  }
  return w.time.map((t, i) => ({
    timestamp: t + 'Z', // tijd is UTC
    temperature: w.temperature_2m[i],
    humidity: w.relative_humidity_2m[i],
    pressure: w.surface_pressure[i],
  }))
}