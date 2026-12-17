import { useState } from 'react'

export interface Datum {
  label: string
  value: number
  color?: string
}

export function BarList({ data, unit }: { data: Datum[]; unit: string }) {
  const max = Math.max(1, ...data.map((item) => item.value))
  return (
    <ul className="bars">
      {data.map((item, index) => (
        <li key={item.label} title={`${item.label}: ${item.value} ${unit}`}>
          <span className="bars-label">{item.label}</span>
          <span className="bars-track">
            <span className="bars-fill" style={{ width: `${(item.value / max) * 100}%`, animationDelay: `${index * 60}ms` }} />
          </span>
          <span className="bars-value">{item.value}</span>
        </li>
      ))}
    </ul>
  )
}

export function StatusSplit({ data, unit }: { data: Datum[]; unit: string }) {
  const total = data.reduce((sum, item) => sum + item.value, 0)
  const [active, setActive] = useState<string | null>(null)
  const current = data.find((item) => item.label === active)
  return (
    <figure className="split">
      <figcaption className="split-figure">
        <strong>{current ? current.value : total}</strong>
        <span>
          {current ? current.label : 'total'} {unit}
        </span>
      </figcaption>
      <div className="split-bar" role="img" aria-label={data.map((item) => `${item.label} ${item.value}`).join(', ')}>
        {total === 0 && <span style={{ flexGrow: 1 }} />}
        {data
          .filter((item) => item.value > 0)
          .map((item) => (
            <span key={item.label} style={{ flexGrow: item.value, background: item.color }} data-dim={active && active !== item.label ? true : undefined} onMouseEnter={() => setActive(item.label)} onMouseLeave={() => setActive(null)} />
          ))}
      </div>
      <table className="split-legend">
        <thead className="sr-only">
          <tr>
            <th>Status</th>
            <th>Count</th>
            <th>Share</th>
          </tr>
        </thead>
        <tbody>
          {data.map((item) => (
            <tr key={item.label} onMouseEnter={() => setActive(item.label)} onMouseLeave={() => setActive(null)}>
              <th scope="row">
                <i style={{ background: item.color }} />
                {item.label}
              </th>
              <td>{item.value}</td>
              <td>{total ? Math.round((item.value / total) * 100) : 0}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
