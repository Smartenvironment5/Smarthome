import { useEffect, useRef, useState } from 'react'
import SensorChart from '../components/SensorChart.jsx'
import { Badge } from '../components/SensorCard.jsx'
import { POLL_MS, fetchTelemetry, fetchWeatherHistory } from '../api/sensorService.js'
import { METRICS, fmt, statusOfReading, timeOf } from '../utils/formatters.js'

const KEYS = Object.keys(METRICS)

export default function DashboardPage({ latest }) {
  const [metric, setMetric] = useState('temperature')
  const [readings, setReadings] = useState(null) // null = laden of niet beschikbaar
  const [error, setError] = useState('')
  const [poging, setPoging] = useState(0)
  const forceRefreshRef = useRef(false)
  const [buiten, setBuiten] = useState([]) // buitenweer van de afgelopen uren
  const [metBuiten, setMetBuiten] = useState(false) // binnen en buiten vergelijken aan/uit
  const id = latest.deviceId

  useEffect(() => {
    let stop = false
    async function loadHistory() {
      const refresh = forceRefreshRef.current
      forceRefreshRef.current = false
      try {
        const list = await fetchTelemetry(id, refresh)
        if (!stop) {
          setReadings(list)
          setError('')
        }
      } catch (err) {
        if (!stop) {
          setReadings(null)
          setError(err.message || 'Historie kon niet worden opgehaald. Probeer het later opnieuw.')
        }
      }
    }
    loadHistory()
    const timer = setInterval(loadHistory, POLL_MS)
    return () => {
      stop = true
      clearInterval(timer)
    }
  }, [id, poging])

  // Buitenweer ophalen, elke 15 minuten (zo vaak ververst Open-Meteo)
  useEffect(() => {
    async function loadBuiten() {
      try {
        setBuiten(await fetchWeatherHistory())
      } catch {
        setBuiten([]) // dan is er geen vergelijk-knop
      }
    }
    loadBuiten()
    const timer = setInterval(loadBuiten, 15 * 60 * 1000)
    return () => clearInterval(timer)
  }, [])

  const from = readings?.[0] && new Date(readings[0].timestamp).toLocaleString('nl-NL', { weekday: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam' })
  const m = METRICS[metric]

  return (
    <div className="stack">
      <div className="card chart-card">
        <div className="chart-head">
          <div>
            <div className="chart-title">
              {metBuiten ? `${m.label} binnen en buiten (${m.unit})` : `${m.label} (${m.unit})`}
            </div>
            <div className="muted small">
              {from ? `Sinds ${from}` : 'Historie'} · {latest.deviceName}
              {metBuiten ? ' (Urban Sense) en Rijswijk (Open-Meteo)' : ` · grens ${m.lo}–${m.hi} ${m.unit}`}
            </div>
          </div>
          <div className="tabs">
            {KEYS.map((k) => (
              <button key={k} className={k === metric ? 'active' : ''} onClick={() => setMetric(k)}>{METRICS[k].label}</button>
            ))}
          </div>
        </div>
        <div className="chart-box">
          {error ? (
            <div className="chart-placeholder" role="alert">
              <div className="icon-box error-box">
                <span className="ms" aria-hidden="true">show_chart</span>
              </div>
              <div className="placeholder-title">Grafiek niet beschikbaar</div>
              <p className="placeholder-text">{error}</p>
              <button
                type="button"
                className="btn-retry"
                onClick={() => {
                  forceRefreshRef.current = true
                  setError('')
                  setReadings(null)
                  setPoging((p) => p + 1)
                }}
              >
                <span className="ms" aria-hidden="true">refresh</span>
                Opnieuw proberen
              </button>
            </div>
          ) : readings === null ? (
            <div className="chart-placeholder">
              <p className="muted">Historie laden…</p>
            </div>
          ) : (
            <SensorChart
              readings={readings}
              metric={metric}
              buiten={buiten}
              metBuiten={metBuiten}
              onToggleBuiten={() => setMetBuiten(!metBuiten)}
              meetpunt={latest.deviceName}
            />
          )}
        </div>
      </div>

      <div className="panel-grid">
        {KEYS.map((k) => {
          const s = statusOfReading(k, latest)
          return (
            <div key={k} className={`card panel ring-${s}`}>
              <div className="room-name small-name">
                <div className="icon-box"><span className="ms" aria-hidden="true">{METRICS[k].icon}</span></div>
                {METRICS[k].label}
              </div>
              <div className="big">{s === 'invalid' ? '—' : fmt(latest[k], METRICS[k].dec)}<small>{METRICS[k].unit}</small></div>
              <Badge status={s} />
              <div className="muted small">Grens {METRICS[k].lo}–{METRICS[k].hi} {METRICS[k].unit} · {timeOf(latest.timestamp)}</div>
            </div>
          )
        })}
        <div className="card panel">
          <div className="room-name small-name">
            <div className="icon-box"><span className="ms" aria-hidden="true">sensors</span></div>
            Metingen
          </div>
          <div className="big">{(latest.msgCount ?? 0).toLocaleString('nl-NL')}</div>
          <div className="muted small">{latest.deviceName} · gemeten {timeOf(latest.timestamp)}</div>
        </div>
      </div>
    </div>
  )
}