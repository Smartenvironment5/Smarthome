import { useState } from 'react'
import { Line } from 'react-chartjs-2'
import { CategoryScale, Chart as ChartJS, Filler, Legend, LinearScale, LineElement, PointElement, Tooltip } from 'chart.js'
import { METRICS, fmt, isMetricValid, timeOf } from '../utils/formatters.js'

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

// Buitenwaarde bij een meting: de laatste waarde van Open-Meteo vóór dat tijdstip
function buitenOp(buiten, metric, ts) {
  const t = new Date(ts).getTime()
  const eerder = buiten.filter((b) => new Date(b.timestamp).getTime() <= t)
  return eerder.length > 0 ? eerder[eerder.length - 1][metric] : null
}

// Binnen (Urban Sense) en buiten (Open-Meteo) in één grafiek, zonder grenzen
function binnenBuitenChart(readings, metric, buiten, meetpunt) {
  const m = METRICS[metric]
  const binnen = readings.map((r) => r[metric])
  const buitenData = readings.map((r) => buitenOp(buiten, metric, r.timestamp))
  const naamBinnen = `Binnen · ${meetpunt} (Urban Sense)`
  const naamBuiten = 'Buiten · Rijswijk (Open-Meteo)'

  // Waarden van nu = de laatste in de lijst
  const binnenNu = binnen[binnen.length - 1]
  const buitenNu = buitenData[buitenData.length - 1]
  const verschil = binnenNu - buitenNu
  const woord = metric === 'temperature' ? (verschil >= 0 ? 'warmer' : 'kouder') : (verschil >= 0 ? 'hoger' : 'lager')

  const data = {
    labels: readings.map((r) => timeOf(r.timestamp)),
    datasets: [
      { label: naamBinnen, data: binnen, borderColor: '#695C49', borderWidth: 3, tension: 0.3, pointRadius: 0 },
      // vlak tussen de twee lijnen = het verschil tussen binnen en buiten
      { label: naamBuiten, data: buitenData, borderColor: '#3E7C99', borderWidth: 3, tension: 0.3, pointRadius: 0, fill: '-1', backgroundColor: 'rgba(62,124,153,0.12)' },
    ],
  }
  const options = {
    ...base,
    scales: {
      x: { grid: { color: '#DDD9D1' } },
      y: { title: { display: true, text: m.unit }, grid: { color: '#E6E3DD' } },
    },
  }

  return (
    <>
      {buitenNu !== null && (
        <div className="vergelijk">
          <span><i className="dot binnen" />{naamBinnen}: <b>{fmt(binnenNu, m.dec)} {m.unit}</b></span>
          <span><i className="dot buiten" />{naamBuiten}: <b>{fmt(buitenNu, m.dec)} {m.unit}</b></span>
          <span className="muted">Binnen is het {fmt(Math.abs(verschil), m.dec)} {m.unit} {woord}</span>
        </div>
      )}
      <div className="chart-canvas"><Line data={data} options={options} /></div>
    </>
  )
}

export default function SensorChart({ readings: all, metric, buiten = [], metBuiten = false, onToggleBuiten, meetpunt }) {
  const [uren, setUren] = useState(4)

  const grens = Date.now() - uren * 60 * 60 * 1000
  const inPeriode = all.filter((r) => new Date(r.timestamp).getTime() >= grens)

  // Knoppen: links de periode, rechts vergelijken met buiten (alleen als er buitenweer is)
  const knoppen = (
    <div className="chart-tools">
      <div className="tabs">
        {PERIODES.map((p) => (
          <button key={p.label} className={p.uren === uren ? 'active' : ''} onClick={() => setUren(p.uren)}>
            {p.label}
          </button>
        ))}
      </div>
      {buiten.length > 0 && (
        <div className="tabs">
          <button className={metBuiten ? 'active' : ''} onClick={onToggleBuiten}>
            Vergelijk met buiten
          </button>
        </div>
      )}
    </div>
  )

  // Alleen geldige metingen (bijv. geen 183 °C of 100% van een kapotte sensor)
  const readings = inPeriode.filter((r) => isMetricValid(metric, r))
  if (readings.length === 0) return <div className="chart-wrap">{knoppen}<p className="muted">Geen geldige metingen in deze periode.</p></div>
  if (metBuiten && buiten.length > 0) return <div className="chart-wrap">{knoppen}{binnenBuitenChart(readings, metric, buiten, meetpunt)}</div>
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
