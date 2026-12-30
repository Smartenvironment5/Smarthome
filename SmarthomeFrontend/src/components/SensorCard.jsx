import { METRICS, STATUS, fmt, isMetricValid, statusOfReading } from '../utils/formatters.js'

const KEYS = Object.keys(METRICS)

export function Badge({ status }) {
  const st = STATUS[status]
  return (
    <span className={`badge ${st.cls}`}>
      <span className="ms" aria-hidden="true">{st.icon}</span>
      {st.text}
    </span>
  )
}

export default function SensorCard({ device, onOpen }) {
  return (
    <div className="card room-card">
      <div className="room-head">
        <div className="room-name">
          <div className="icon-box"><span className="ms" aria-hidden="true">sensors</span></div>
          {device.deviceName}
        </div>
        <button className="link-btn" onClick={() => onOpen(device.deviceId)}>
          Bekijk kamer<span className="ms" aria-hidden="true">chevron_right</span>
        </button>
      </div>
      {KEYS.map((k) => (
        <div key={k} className="metric-row">
          <span className="muted">{METRICS[k].label}</span>
          {isMetricValid(k, device) ? (
            <span className="metric-val">
              <b>{fmt(device[k], METRICS[k].dec)}</b> <small>{METRICS[k].unit}</small>
              <Badge status={statusOfReading(k, device)} />
            </span>
          ) : (
            <Badge status="invalid" />
          )}
        </div>
      ))}
    </div>
  )
}
