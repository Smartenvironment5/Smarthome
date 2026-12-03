import { useEffect, useState } from 'react'
import SensorChart from '../components/SensorChart.jsx'
import { Badge } from '../components/SensorCard.jsx'
import { POLL_MS, fetchTelemetry } from '../api/sensorService.js'
import { METRICS, fmt, statusOf, timeOf } from '../utils/formatters.js'

const KEYS = Object.keys(METRICS)

export default function DashboardPage({ latest }) {
  const [metric, setMetric] = useState('temperature')
  const [readings, setReadings] = useState(null) // null = laden
  const [error, setError] = useState('')
  const id = latest.deviceId

  useEffect(() => {
    let stop = false
    async function load() {
      try {
        const list = await fetchTelemetry(id)
        if (!stop) {
          setReadings(list)
          setError('')
        }
      } catch {
        if (!stop) setError('Historie kon niet worden opgehaald. Probeer het later opnieuw.')
      }
    }
    load()
    const timer = setInterval(load, POLL_MS)
    return () => {
      stop = true
      clearInterval(timer)
    }
  }, [id])

  const from = readings?.[0] && new Date(readings[0].timestamp).toLocaleString('nl-NL', { weekday: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam' })
  const m = METRICS[metric] // undefined bij 'compare'

  return (
    <div className="stack">
      <div className="card chart-card">
        <div className="chart-head">
          <div>
            <div className="chart-title">{m ? `${m.label} (${m.unit})` : 'Temperatuur vs. luchtvochtigheid'}</div>
            <div className="muted small">
              {from ? `Sinds ${from}` : 'Historie'} · {latest.deviceName}{m && ` · grens ${m.lo}–${m.hi} ${m.unit}`}
            </div>
          </div>
          <div className="tabs">
            {KEYS.map((k) => (
              <button key={k} className={k === metric ? 'active' : ''} onClick={() => setMetric(k)}>{METRICS[k].label}</button>
            ))}
            <button className={metric === 'compare' ? 'active' : ''} onClick={() => setMetric('compare')}>Vergelijk</button>
          </div>
        </div>
        <div className="chart-box">
          {error ? <p className="error">{error}</p> : readings === null ? <p className="muted">Historie laden…</p> : <SensorChart readings={readings} metric={metric} />}
        </div>
      </div>

      <div className="panel-grid">
        {KEYS.map((k) => {
          const s = statusOf(k, latest[k])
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
          <div className="big">{latest.msgCount.toLocaleString('nl-NL')}</div>
          <div className="muted small">{latest.deviceName} · gemeten {timeOf(latest.timestamp)}</div>
        </div>
      </div>
    </div>
  )
}
