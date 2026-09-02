'use client'

import { useEffect, useState } from 'react'
import { X, Loader2 } from 'lucide-react'
import { apiFetch } from '@/lib/api'

const STATES = [
  'AC','AL','AM','AP','BA','CE','DF','ES','GO','MA','MG','MS','MT',
  'PA','PB','PE','PI','PR','RJ','RN','RO','RR','RS','SC','SE','SP','TO',
]

const INPUT_CLASS =
  'w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition placeholder:text-slate-400 dark:placeholder:text-slate-500'

export interface EditableProperty {
  id: string
  address: string
  neighborhood: string
  city: string
  state: string
  rentValue: number | string
  status: 'OCCUPIED' | 'VACANT'
  tenantName: string | null
  tenantEmail: string | null
  agencyName: string | null
  contractStart: string | null
  contractEnd: string | null
}

interface Props {
  open: boolean
  property: EditableProperty
  onClose: () => void
  onSaved: () => void
}

// The API stores dates as ISO strings; <input type="date"> needs YYYY-MM-DD.
function toDateInput(value: string | null) {
  return value ? value.slice(0, 10) : ''
}

export function EditPropertyModal({ open, property, onClose, onSaved }: Props) {
  const [address, setAddress] = useState(property.address)
  const [neighborhood, setNeighborhood] = useState(property.neighborhood)
  const [city, setCity] = useState(property.city)
  const [state, setState] = useState(property.state)
  const [rentValue, setRentValue] = useState(String(property.rentValue))
  const [status, setStatus] = useState<'OCCUPIED' | 'VACANT'>(property.status)
  const [tenantName, setTenantName] = useState(property.tenantName ?? '')
  const [tenantEmail, setTenantEmail] = useState(property.tenantEmail ?? '')
  const [agencyName, setAgencyName] = useState(property.agencyName ?? '')
  const [contractStart, setContractStart] = useState(toDateInput(property.contractStart))
  const [contractEnd, setContractEnd] = useState(toDateInput(property.contractEnd))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Refill the form whenever a different property (or fresh data) arrives.
  useEffect(() => {
    setAddress(property.address)
    setNeighborhood(property.neighborhood)
    setCity(property.city)
    setState(property.state)
    setRentValue(String(property.rentValue))
    setStatus(property.status)
    setTenantName(property.tenantName ?? '')
    setTenantEmail(property.tenantEmail ?? '')
    setAgencyName(property.agencyName ?? '')
    setContractStart(toDateInput(property.contractStart))
    setContractEnd(toDateInput(property.contractEnd))
    setError('')
  }, [property])

  if (!open) return null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const rent = Number(rentValue)
    if (!address.trim()) {
      setError('O endereço não pode ficar vazio.')
      return
    }
    if (!Number.isFinite(rent) || rent < 0) {
      setError('Informe um valor de aluguel válido.')
      return
    }

    setSaving(true)
    setError('')
    try {
      await apiFetch(`/api/properties/${property.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          address: address.trim(),
          neighborhood: neighborhood.trim(),
          city: city.trim(),
          state,
          rentValue: rent,
          status,
          tenantName: tenantName.trim() || null,
          tenantEmail: tenantEmail.trim() || null,
          agencyName: agencyName.trim() || null,
          contractStart: contractStart || null,
          contractEnd: contractEnd || null,
        }),
      })
      onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg shadow-xl my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <h2 className="font-semibold text-slate-900 dark:text-white">Editar imóvel</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition" aria-label="Fechar">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          <div>
            <label htmlFor="ed-address" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">Endereço</label>
            <input id="ed-address" type="text" value={address} onChange={(e) => setAddress(e.target.value)} className={INPUT_CLASS} required />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ed-neigh" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">Bairro</label>
              <input id="ed-neigh" type="text" value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} className={INPUT_CLASS} />
            </div>
            <div>
              <label htmlFor="ed-city" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">Cidade</label>
              <input id="ed-city" type="text" value={city} onChange={(e) => setCity(e.target.value)} className={INPUT_CLASS} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="ed-state" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">UF</label>
              <select id="ed-state" value={state} onChange={(e) => setState(e.target.value)} className={INPUT_CLASS}>
                {STATES.map((uf) => <option key={uf} value={uf}>{uf}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="ed-rent" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">Aluguel (R$)</label>
              <input id="ed-rent" type="number" step="0.01" min="0" value={rentValue} onChange={(e) => setRentValue(e.target.value)} className={INPUT_CLASS} required />
            </div>
            <div>
              <label htmlFor="ed-status" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">Situação</label>
              <select id="ed-status" value={status} onChange={(e) => setStatus(e.target.value as 'OCCUPIED' | 'VACANT')} className={INPUT_CLASS}>
                <option value="OCCUPIED">Ocupado</option>
                <option value="VACANT">Vago</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ed-tenant" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">Inquilino</label>
              <input id="ed-tenant" type="text" value={tenantName} onChange={(e) => setTenantName(e.target.value)} className={INPUT_CLASS} placeholder="Opcional" />
            </div>
            <div>
              <label htmlFor="ed-agency" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">Imobiliária</label>
              <input id="ed-agency" type="text" value={agencyName} onChange={(e) => setAgencyName(e.target.value)} className={INPUT_CLASS} placeholder="Opcional" />
            </div>
          </div>

          <div>
            <label htmlFor="ed-temail" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">E-mail do inquilino</label>
            <input id="ed-temail" type="email" value={tenantEmail} onChange={(e) => setTenantEmail(e.target.value)} className={INPUT_CLASS} placeholder="Opcional" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ed-cstart" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">Início do contrato</label>
              <input id="ed-cstart" type="date" value={contractStart} onChange={(e) => setContractStart(e.target.value)} className={INPUT_CLASS} />
            </div>
            <div>
              <label htmlFor="ed-cend" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">Término do contrato</label>
              <input id="ed-cend" type="date" value={contractEnd} onChange={(e) => setContractEnd(e.target.value)} className={INPUT_CLASS} />
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/50 px-3 py-2 rounded-lg">{error}</p>
          )}

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition">
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white text-sm font-medium transition">
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Salvar alterações
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
