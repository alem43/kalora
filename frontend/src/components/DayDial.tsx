import { useEffect, useState } from 'react'

const C = 160

function pt(r: number, deg: number) {
  const a = (deg * Math.PI) / 180
  return [C + r * Math.sin(a), C - r * Math.cos(a)] as const
}

function arc(r: number, from: number, to: number) {
  const [x0, y0] = pt(r, from)
  const [x1, y1] = pt(r, to)
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`
}

// Noon at the top, midnight at the bottom. 0deg = noon, clockwise.
const hourToDeg = (h: number) => (h - 12) * 15

export function DayDial({
  className,
  bare = false,
}: {
  className?: string
  bare?: boolean
}) {
  const [hour, setHour] = useState<number | null>(null)

  useEffect(() => {
    if (bare) return
    const tick = () => {
      const d = new Date()
      setHour(d.getHours() + d.getMinutes() / 60)
    }
    tick()
    const id = setInterval(tick, 60_000)
    return () => clearInterval(id)
  }, [bare])

  const marker = hour === null ? null : pt(110, hourToDeg(hour))

  return (
    <svg viewBox="0 0 320 320" className={className} aria-hidden="true">
      {/* avocado cross-section */}
      <circle cx={C} cy={C} r="84" fill="#D3E28F" fillOpacity="0.08" />
      <circle cx={C} cy={C} r="62" fill="#D3E28F" fillOpacity="0.16" />
      <circle cx={C} cy={C} r="30" fill="#A9714B" />
      <ellipse cx="150" cy="150" rx="9" ry="6" fill="#C48B63" transform="rotate(-35 150 150)" />

      {/* day (fuel) and night (debt) */}
      <path d={arc(110, -87, 87)} stroke="#D3E28F" strokeWidth="14" strokeLinecap="round" fill="none" />
      <path d={arc(110, 93, 267)} stroke="#A9714B" strokeWidth="14" strokeLinecap="round" fill="none" />

      {/* hour ticks */}
      {Array.from({ length: 24 }, (_, h) => {
        const major = h % 6 === 0
        const [x0, y0] = pt(major ? 124 : 128, hourToDeg(h))
        const [x1, y1] = pt(138, hourToDeg(h))
        return (
          <line
            key={h}
            x1={x0}
            y1={y0}
            x2={x1}
            y2={y1}
            stroke="white"
            strokeOpacity={major ? 0.7 : 0.28}
            strokeWidth={major ? 2 : 1.5}
            strokeLinecap="round"
          />
        )
      })}

      {!bare && (
        <g fill="white" fillOpacity="0.7" fontSize="11" textAnchor="middle" fontFamily="var(--font-sans)">
          <text x={C} y={C - 70}>Noon</text>
          <text x={C} y={C + 78}>Midnight</text>
          <text x={C - 80} y={C + 4}>6 am</text>
          <text x={C + 80} y={C + 4}>6 pm</text>
        </g>
      )}

      {marker && (
        <circle cx={marker[0]} cy={marker[1]} r="9" fill="white" stroke="#12301F" strokeWidth="4" />
      )}
    </svg>
  )
}
