'use client'

import { useState } from 'react'
import { apiFetch } from '@/lib/api'
import { EventIcon, eventLabel, EventType } from './EventBadge'
import { X, Loader2 } from 'lucide-react'

const EVENT_TYPES: EventType[] = [
  'RENT_RECEIVED',
  'TRANSFER_MADE',
  'IPTU_PAID',
  'CONTRACT_RENEWED',
  'INSPECTION',
  'OTHER',
]

// Types that represent money moving; the others hide the amount field.
const FINANCIAL_TYPES: EventType[] = ['RENT_RECEIVED', 'TRANSFER_MADE', 'IPTU_PAID']

interface Props {
  open: boolean
  propertyId: string
  onClose: () => void
  onCreated: () => void
}

export function NewEventModal({ open, propertyId, onClose, onCreated }: Props) {
  const [type, setType] = useState<EventType>('RENT_RECEIVED')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!open) return null

  const isFinancial = FINANCIAL_TYPES.includes(type)

  function reset() {
    setType('RENT_RECEIVED')
    setDescription('')
    setAmount('')
    setDate(new Date().toISOString().slice(0, 10))
    setError(null)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!description.trim()) {
      setError('Descreva o evento.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await apiFetch(`/api/properties/${propertyId}/events`, {
        method: 'POST',
        body: JSON.stringify({
          type,
          description: description.trim(),
          amount: isFinancial && amount ? Number(amount) : undefined,
          // Anchor to midday UTC so the date does not slip a day across timezones.
          date: new Date(`${date}T12:00:00`).toISOString(),
        }),
      })
      reset()
      onCreated()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Nao foi possivel salvar o evento.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <h2 className="font-semibold text-slate-900 dark:text-white">Novo evento</h2>
          <button
            onClick={() => { reset(); onClose() }}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              Tipo de evento
            </label>
            <div className="grid grid-cols-2 gap-2">
              {EVENT_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-medium transition text-left ${
                    type === t
                      ? 'border-brand-500 bg-brand-50 dark:bg-brand-950 text-brand-700 dark:text-brand-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  <EventIcon type={t} className="w-4 h-4 shrink-0" />
                  <span className="truncate">{eventLabel(t)}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="ev-desc" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              Descricao
            </label>
            <input
              id="ev-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex: Aluguel de marco/2026 recebido pela Lello"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            {isFinancial && (
              <div>
                <label htmlFor="ev-amount" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                  Valor (R$)
                </label>
                <input
                  id="ev-amount"
                  type="number"
                  step="0.01"
                  min="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0,00"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition"
                />
              </div>
            )}
            <div className={isFinancial ? '' : 'col-span-2'}>
              <label htmlFor="ev-date" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                Data
              </label>
              <input
                id="ev-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition"
              />
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/50 px-3 py-2 rounded-lg">
              {error}
            </p>
          )}

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={() => { reset(); onClose() }}
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white text-sm font-medium transition"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Salvar evento
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
