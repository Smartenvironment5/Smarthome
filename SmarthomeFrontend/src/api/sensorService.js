import { get } from './apiClient.js'

export const POLL_MS = 30000

// Urban Sense-sensoren (via onze backend)
export const fetchLatest = () => get('/devices/latest')

export const fetchTelemetry = async (deviceId) =>
  (await get(`/devices/${encodeURIComponent(deviceId)}/telemetry`)).measurements.toReversed()

// Buitenweer van nu (Open-Meteo, via onze backend)
export const fetchWeather = () => get('/weather')

// Buitenweer van de afgelopen uren, in dezelfde vorm als de Urban Sense-metingen
export const fetchWeatherHistory = async () => {
  const w = (await get('/weather/history')).minutely_15
  return w.time.map((t, i) => ({
    timestamp: t + 'Z', // tijd is UTC
    temperature: w.temperature_2m[i],
    humidity: w.relative_humidity_2m[i],
    pressure: w.surface_pressure[i],
  }))
}
