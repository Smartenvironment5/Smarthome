import { METRICS, fmt, statusOf } from '../utils/formatters.js'
import SensorCard, { Badge } from './SensorCard.jsx'
import WeatherCard from './WeatherCard.jsx'

const KEYS = Object.keys(METRICS)

function alertsFor(devices) {
  const alerts = []
  devices.forEach((d) => {
    KEYS.forEach((k) => {
      const s = statusOf(k, d[k])
      const m = METRICS[k]
      const value = `${m.label.toLowerCase()} ${fmt(d[k], m.dec)} ${m.unit}`
      if (s === 'invalid') alerts.push({ room: d.deviceName, status: s, text: `${value} kan niet, sensor mogelijk defect` })
      else if (s !== 'ok') alerts.push({ room: d.deviceName, status: s, text: `${value} (grens ${m.lo}–${m.hi} ${m.unit})` })
    })
  })
  return alerts
}

export default function SensorDashboard({ devices, open }) {
  const alerts = alertsFor(devices)
  return (
    <div className="stack">
      {alerts.length > 0 && (
        <div className="card alerts">
          <div className="icon-box warn"><span className="ms" aria-hidden="true">notifications</span></div>
          <div className="alerts-list">
            <div className="alerts-title">{alerts.length} {alerts.length === 1 ? 'melding' : 'meldingen'}</div>
            {alerts.map((a, i) => (
              <div key={i} className="alert-row">
                <Badge status={a.status} />
                <span><b>{a.room}</b> · {a.text}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="room-grid">
        <WeatherCard />
        {devices.map((d) => (
          <SensorCard key={d.deviceId} device={d} onOpen={open} />
        ))}
      </div>
    </div>
  )
}
