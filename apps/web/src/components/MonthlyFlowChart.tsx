'use client'

import { useState } from 'react'
import { Table2, BarChart3 } from 'lucide-react'

export interface MonthlyBucket {
  month: string // 'YYYY-MM'
  received: number
  transferred: number
}

// Palette validated with the dataviz validator against both surfaces:
// light (#ffffff card) and dark (#0f172a card). Emerald holds in both modes;
// blue steps down one for the dark band (OKLCH L 0.48-0.67).
const SERIES = [
  { key: 'received' as const, label: 'Aluguel recebido', fill: 'fill-[#059669]' },
  { key: 'transferred' as const, label: 'Repasse realizado', fill: 'fill-[#1667f0] dark:fill-[#2d87fb]' },
]

const W = 720
const H = 220
const PAD = { top: 12, right: 12, bottom: 28, left: 52 }
const PLOT_W = W - PAD.left - PAD.right
const PLOT_H = H - PAD.top - PAD.bottom

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

function formatAxis(value: number) {
  if (value >= 1000) return `${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}k`
  return String(value)
}

function monthLabel(month: string) {
  const [year, m] = month.split('-')
  const names = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
  return { short: names[Number(m) - 1], year: year.slice(2) }
}

function niceMax(value: number) {
  if (value <= 0) return 1000
  const magnitude = Math.pow(10, Math.floor(Math.log10(value)))
  return Math.ceil(value / magnitude) * magnitude
}

export function MonthlyFlowChart({ data }: { data: MonthlyBucket[] }) {
  const [hovered, setHovered] = useState<number | null>(null)
  const [showTable, setShowTable] = useState(false)

  const rawMax = Math.max(...data.flatMap((d) => [d.received, d.transferred]), 0)
  const max = niceMax(rawMax)
  const hasData = rawMax > 0

  const groupW = PLOT_W / data.length
  const barW = Math.min(18, (groupW - 6) / 2)
  const ticks = [0, max / 2, max]

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
      <div className="flex items-start justify-between gap-4 mb-1">
        <div>
          <h2 className="font-semibold text-slate-900 dark:text-white">Fluxo dos últimos 12 meses</h2>
          <p className="text-xs text-slate-400 mt-0.5">Consolidado de toda a carteira</p>
        </div>
        <button
          onClick={() => setShowTable((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 rounded-lg transition shrink-0"
        >
          {showTable ? <BarChart3 className="w-3.5 h-3.5" /> : <Table2 className="w-3.5 h-3.5" />}
          {showTable ? 'Gráfico' : 'Tabela'}
        </button>
      </div>

      {/* Legend — identity is never carried by color alone. */}
      <div className="flex items-center gap-4 mt-3 mb-2">
        {SERIES.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
            <svg width="10" height="10" aria-hidden="true">
              <rect width="10" height="10" rx="2" className={s.fill} />
            </svg>
            {s.label}
          </span>
        ))}
      </div>

      {showTable ? (
        <div className="overflow-x-auto -mx-2 px-2">
          <table className="w-full text-sm mt-2">
            <thead>
              <tr className="text-left text-xs text-slate-400 border-b border-slate-100 dark:border-slate-800">
                <th className="py-2 font-medium">Mês</th>
                <th className="py-2 font-medium text-right">Recebido</th>
                <th className="py-2 font-medium text-right">Repassado</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => {
                const { short, year } = monthLabel(d.month)
                return (
                  <tr key={d.month} className="border-b border-slate-50 dark:border-slate-800/50">
                    <td className="py-2 text-slate-600 dark:text-slate-300">{short}/{year}</td>
                    <td className="py-2 text-right text-slate-800 dark:text-slate-200 tabular-nums">{formatCurrency(d.received)}</td>
                    <td className="py-2 text-right text-slate-800 dark:text-slate-200 tabular-nums">{formatCurrency(d.transferred)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : !hasData ? (
        <div className="text-center py-14">
          <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Sem movimentação financeira ainda</p>
          <p className="text-xs text-slate-400 mt-1">Registre eventos de aluguel e repasse nos imóveis</p>
        </div>
      ) : (
        <div className="relative mt-2 overflow-x-auto">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full h-auto min-w-[560px]"
            role="img"
            aria-label="Gráfico de barras com aluguel recebido e repasse realizado por mês nos últimos 12 meses"
          >
            {/* Recessive gridlines and axis labels */}
            {ticks.map((t) => {
              const y = PAD.top + PLOT_H - (t / max) * PLOT_H
              return (
                <g key={t}>
                  <line
                    x1={PAD.left} x2={W - PAD.right} y1={y} y2={y}
                    className="stroke-slate-100 dark:stroke-slate-800" strokeWidth="1"
                  />
                  <text
                    x={PAD.left - 8} y={y + 4} textAnchor="end"
                    className="fill-slate-400 text-[11px]"
                  >
                    {formatAxis(t)}
                  </text>
                </g>
              )
            })}

            {data.map((d, i) => {
              const gx = PAD.left + i * groupW
              const centre = gx + groupW / 2
              const { short, year } = monthLabel(d.month)
              const isHovered = hovered === i

              return (
                <g
                  key={d.month}
                  onMouseEnter={() => setHovered(i)}
                  onMouseLeave={() => setHovered(null)}
                >
                  {/* Hit target wider than the marks */}
                  <rect
                    x={gx} y={PAD.top} width={groupW} height={PLOT_H}
                    className={isHovered ? 'fill-slate-50 dark:fill-slate-800/40' : 'fill-transparent'}
                  />
                  {SERIES.map((s, si) => {
                    const value = d[s.key]
                    if (value <= 0) return null
                    const h = Math.max((value / max) * PLOT_H, 2)
                    // 2px surface gap between the two adjacent fills
                    const x = centre - barW - 1 + si * (barW + 2)
                    return (
                      <rect
                        key={s.key}
                        x={x}
                        y={PAD.top + PLOT_H - h}
                        width={barW}
                        height={h}
                        rx="4"
                        className={s.fill}
                      />
                    )
                  })}
                  <text
                    x={centre} y={H - 10} textAnchor="middle"
                    className={isHovered ? 'fill-slate-700 dark:fill-slate-200 text-[11px]' : 'fill-slate-400 text-[11px]'}
                  >
                    {short}
                    {short === 'jan' ? `/${year}` : ''}
                  </text>
                </g>
              )
            })}
          </svg>

          {hovered !== null && (
            <div
              className="absolute top-0 pointer-events-none bg-slate-900 dark:bg-slate-700 text-white rounded-lg px-3 py-2 shadow-lg text-xs z-10"
              style={{
                // Clamped so the tooltip never spills past the card on the
                // first and last months.
                left: `${Math.min(
                  85,
                  Math.max(15, ((PAD.left + hovered * groupW + groupW / 2) / W) * 100),
                )}%`,
                transform: 'translateX(-50%)',
              }}
            >
              <p className="font-semibold mb-1">
                {monthLabel(data[hovered].month).short}/{monthLabel(data[hovered].month).year}
              </p>
              {SERIES.map((s) => (
                <p key={s.key} className="flex items-center gap-2 whitespace-nowrap">
                  <svg width="8" height="8" aria-hidden="true">
                    <rect width="8" height="8" rx="2" className={s.fill} />
                  </svg>
                  <span className="text-slate-300">{s.label}:</span>
                  <span className="font-medium tabular-nums">{formatCurrency(data[hovered][s.key])}</span>
                </p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
