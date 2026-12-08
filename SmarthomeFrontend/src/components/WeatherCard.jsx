import { useEffect, useState } from 'react'
import { fetchWeather } from '../api/sensorService.js'
import { METRICS, fmt, timeOf } from '../utils/formatters.js'

// Open-Meteo gebruikt andere namen: links onze naam, rechts die van Open-Meteo
const VELDEN = { temperature: 'temperature_2m', humidity: 'relative_humidity_2m', pressure: 'surface_pressure' }

// Kaart met het buitenweer van nu
export default function WeatherCard() {
  const [weer, setWeer] = useState(null) // null = nog niet geladen
  const [error, setError] = useState('')

  // Ophalen bij het laden en daarna elke 15 minuten
  useEffect(() => {
    async function load() {
      try {
        const data = await fetchWeather()
        setWeer(data.current)
        setError('')
      } catch {
        setError('Buitenweer niet beschikbaar.')
      }
    }
    load()
    const timer = setInterval(load, 15 * 60 * 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="card room-card">
      <div className="room-head">
        <div className="room-name">
          <div className="icon-box"><span className="ms" aria-hidden="true">partly_cloudy_day</span></div>
          Buiten · Rijswijk
        </div>
        {/* tijd is UTC, daarom de 'Z' erachter */}
        {weer && <span className="muted small">Open-Meteo · {timeOf(weer.time + 'Z')}</span>}
      </div>

      {error && <p className="error">{error}</p>}
      {!error && !weer && <p className="muted">Buitenweer laden…</p>}

      {weer && Object.keys(VELDEN).map((k) => (
        <div key={k} className="metric-row">
          <span className="muted">{METRICS[k].label}</span>
          <span className="metric-val">
            <b>{fmt(weer[VELDEN[k]], METRICS[k].dec)}</b> <small>{METRICS[k].unit}</small>
          </span>
        </div>
      ))}
    </div>
  )
}
