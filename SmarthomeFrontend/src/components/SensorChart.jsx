import { useState } from 'react'
import { Line } from 'react-chartjs-2'
import { CategoryScale, Chart as ChartJS, Filler, Legend, LinearScale, LineElement, PointElement, Tooltip } from 'chart.js'
import { METRICS, isValid, timeOf } from '../utils/formatters.js'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip, Legend)
ChartJS.defaults.font.family = "'Plus Jakarta Sans', system-ui, sans-serif"
ChartJS.defaults.color = '#5A5650'

const PERIODES = [
  { label: '30 min', uren: 0.5 },
  { label: '1 uur', uren: 1 },
  { label: '2 uur', uren: 2 },
  { label: '4 uur', uren: 4 },
]

const base = {
  responsive: true,
  maintainAspectRatio: false,
  animation: false,
  interaction: { mode: 'index', intersect: false },
  plugins: { legend: { position: 'bottom', labels: { boxHeight: 3, boxWidth: 22 } } },
}

function compareChart(readings) {
  const t = METRICS.temperature
  const h = METRICS.humidity
  const data = {
    labels: readings.map((r) => timeOf(r.timestamp)),
    datasets: [
      { label: `${t.label} (${t.unit})`, data: readings.map((r) => r.temperature), yAxisID: 'y', borderColor: '#695C49', borderWidth: 3, tension: 0.3, pointRadius: readings.length > 30 ? 0 : 3 },
      { label: `${h.label} (${h.unit})`, data: readings.map((r) => r.humidity), yAxisID: 'y1', borderColor: '#1F45B8', borderWidth: 3, tension: 0.3, pointRadius: readings.length > 30 ? 0 : 3 },
    ],
  }
  const options = {
    ...base,
    scales: {
      x: { grid: { color: '#DDD9D1' } },
      y: { position: 'left', suggestedMin: t.min, suggestedMax: t.max, title: { display: true, text: t.unit }, grid: { color: '#E6E3DD' } },
      y1: { position: 'right', suggestedMin: h.min, suggestedMax: h.max, title: { display: true, text: h.unit }, grid: { drawOnChartArea: false } },
    },
  }
  return <Line data={data} options={options} />
}

export default function SensorChart({ readings: all, metric }) {
  const [uren, setUren] = useState(4)

  const grens = Date.now() - uren * 60 * 60 * 1000
  const inPeriode = all.filter((r) => new Date(r.timestamp).getTime() >= grens)

  const knoppen = (
    <div className="tabs">
      {PERIODES.map((p) => (
        <button key={p.label} className={p.uren === uren ? 'active' : ''} onClick={() => setUren(p.uren)}>
          {p.label}
        </button>
      ))}
    </div>
  )

  const keys = metric === 'compare' ? ['temperature', 'humidity'] : [metric]
  const readings = inPeriode.filter((r) => keys.every((k) => isValid(k, r[k])))
  if (readings.length === 0) return <div className="chart-wrap">{knoppen}<p className="muted">Geen geldige metingen in deze periode.</p></div>
  if (metric === 'compare') return <div className="chart-wrap">{knoppen}<div className="chart-canvas">{compareChart(readings)}</div></div>
  const m = METRICS[metric]

  const flat = (v) => readings.map(() => v)
  const data = {
    labels: readings.map((r) => timeOf(r.timestamp)),
    datasets: [
      { label: 'Gemeten', data: readings.map((r) => r[metric]), borderColor: '#695C49', backgroundColor: 'rgba(105,92,73,0.1)', fill: 'origin', borderWidth: 3, tension: 0.3, pointRadius: readings.length > 30 ? 0 : 3 },
      { label: `Max ${m.hi} ${m.unit}`, data: flat(m.hi), borderColor: '#A13F00', borderDash: [6, 5], borderWidth: 1.5, pointRadius: 0 },
      { label: `Min ${m.lo} ${m.unit}`, data: flat(m.lo), borderColor: '#1F45B8', borderDash: [6, 5], borderWidth: 1.5, pointRadius: 0, fill: '-1', backgroundColor: 'rgba(29,107,63,0.07)' },
    ],
  }

  const options = {
    ...base,
    scales: {
      x: { grid: { color: '#DDD9D1' } },
      y: { suggestedMin: m.min, suggestedMax: m.max, grid: { color: '#E6E3DD' } },
    },
  }

  return <div className="chart-wrap">{knoppen}<div className="chart-canvas"><Line data={data} options={options} /></div></div>
}
