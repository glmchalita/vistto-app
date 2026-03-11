'use client'

import { useState } from 'react'
import { X, Loader2, Search } from 'lucide-react'
import { apiFetch } from '@/lib/api'

interface NewPropertyModalProps {
  open: boolean
  onClose: () => void
  onCreated: () => void
}

const STATES = [
  'AC','AL','AM','AP','BA','CE','DF','ES','GO','MA','MG','MS','MT',
  'PA','PB','PE','PI','PR','RJ','RN','RO','RR','RS','SC','SE','SP','TO',
]

const INPUT_CLASS = 'w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition placeholder:text-slate-400 dark:placeholder:text-slate-500'
const INPUT_LOCKED = 'w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 text-sm cursor-not-allowed'

export function NewPropertyModal({ open, onClose, onCreated }: NewPropertyModalProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [cep, setCep] = useState('')
  const [cepLoading, setCepLoading] = useState(false)
  const [cepFilled, setCepFilled] = useState(false)
  const [address, setAddress] = useState('')
  const [number, setNumber] = useState('')
  const [complement, setComplement] = useState('')
  const [neighborhood, setNeighborhood] = useState('')
  const [city, setCity] = useState('')
  const [state, setState] = useState('')
  const [rentCents, setRentCents] = useState(0)
  const [status, setStatus] = useState<'OCCUPIED' | 'VACANT'>('OCCUPIED')
  const [tenantName, setTenantName] = useState('')
  const [tenantEmail, setTenantEmail] = useState('')
  const [agencyName, setAgencyName] = useState('')
  const [contractStart, setContractStart] = useState('')
  const [contractEnd, setContractEnd] = useState('')

  if (!open) return null

  function reset() {
    setCep('')
    setCepFilled(false)
    setAddress('')
    setNumber('')
    setComplement('')
    setNeighborhood('')
    setCity('')
    setState('')
    setRentCents(0)
    setStatus('OCCUPIED')
    setTenantName('')
    setTenantEmail('')
    setAgencyName('')
    setContractStart('')
    setContractEnd('')
    setError('')
  }

  async function fetchCep(rawCep: string) {
    const cleanCep = rawCep.replace(/\D/g, '')
    if (cleanCep.length !== 8) return

    setCepLoading(true)
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`)
      const data = await res.json()
      if (data.erro) {
        setError('CEP não encontrado.')
        return
      }
      setAddress(data.logradouro || '')
      setNeighborhood(data.bairro || '')
      setCity(data.localidade || '')
      setState(data.uf || '')
      setCepFilled(true)
      setError('')
    } catch {
      setError('Erro ao buscar CEP.')
    } finally {
      setCepLoading(false)
    }
  }

  function handleCepChange(value: string) {
    const digits = value.replace(/\D/g, '').slice(0, 8)
    const formatted = digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits
    setCep(formatted)
    if (digits.length < 8 && cepFilled) {
      setCepFilled(false)
      setAddress('')
      setNeighborhood('')
      setCity('')
      setState('')
    }
    if (digits.length === 8) fetchCep(digits)
  }

  function formatCurrencyInput(cents: number): string {
    return (cents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }

  function handleRentChange(value: string) {
    const digits = value.replace(/\D/g, '')
    setRentCents(Number(digits))
  }

  function buildFullAddress(): string {
    let full = address
    if (number) full += `, ${number}`
    if (complement) full += ` - ${complement}`
    return full
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      await apiFetch('/api/properties', {
        method: 'POST',
        body: JSON.stringify({
          address: buildFullAddress(),
          neighborhood,
          city,
          state,
          rentValue: rentCents / 100,
          status,
          ...(tenantName && { tenantName }),
          ...(tenantEmail && { tenantEmail }),
          ...(agencyName && { agencyName }),
          ...(contractStart && { contractStart }),
          ...(contractEnd && { contractEnd }),
        }),
      })
      reset()
      onCreated()
    } catch (err: any) {
      setError(err.message ?? 'Erro ao cadastrar imóvel.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 pb-0">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Novo imóvel</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* CEP */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              CEP
            </label>
            <div className="relative">
              <input
                type="text"
                value={cep}
                onChange={(e) => handleCepChange(e.target.value)}
                className={INPUT_CLASS + ' pr-10'}
                placeholder="00000-000"
                inputMode="numeric"
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                {cepLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              </div>
            </div>
          </div>

          {/* Rua */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Rua *
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className={cepFilled ? INPUT_LOCKED : INPUT_CLASS}
              placeholder="Nome da rua"
              readOnly={cepFilled}
              required
            />
          </div>

          {/* Número + Complemento */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Número *
              </label>
              <input
                type="text"
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                className={INPUT_CLASS}
                placeholder="123"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Complemento
              </label>
              <input
                type="text"
                value={complement}
                onChange={(e) => setComplement(e.target.value)}
                className={INPUT_CLASS}
                placeholder="Apto 101"
              />
            </div>
          </div>

          {/* Bairro + Cidade */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Bairro *
              </label>
              <input
                type="text"
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                className={cepFilled ? INPUT_LOCKED : INPUT_CLASS}
                placeholder="Centro"
                readOnly={cepFilled}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Cidade *
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className={cepFilled ? INPUT_LOCKED : INPUT_CLASS}
                placeholder="São Paulo"
                readOnly={cepFilled}
                required
              />
            </div>
          </div>

          {/* Estado + Aluguel */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Estado *
              </label>
              <select
                value={state}
                onChange={(e) => setState(e.target.value)}
                className={cepFilled ? INPUT_LOCKED : INPUT_CLASS}
                disabled={cepFilled}
                required
              >
                <option value="">Selecione</option>
                {STATES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Aluguel mensal (R$) *
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={rentCents === 0 ? '' : formatCurrencyInput(rentCents)}
                onChange={(e) => handleRentChange(e.target.value)}
                className={INPUT_CLASS}
                placeholder="0,00"
                required
              />
            </div>
          </div>

          {/* Status */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Status
            </label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStatus('OCCUPIED')}
                className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition ${
                  status === 'OCCUPIED'
                    ? 'bg-emerald-50 dark:bg-emerald-950 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-400'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                }`}
              >
                Ocupado
              </button>
              <button
                type="button"
                onClick={() => setStatus('VACANT')}
                className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition ${
                  status === 'VACANT'
                    ? 'bg-amber-50 dark:bg-amber-950 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-400'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                }`}
              >
                Vago
              </button>
            </div>
          </div>

          {/* Inquilino (condicional) */}
          {status === 'OCCUPIED' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Inquilino
                </label>
                <input
                  type="text"
                  value={tenantName}
                  onChange={(e) => setTenantName(e.target.value)}
                  className={INPUT_CLASS}
                  placeholder="Nome do inquilino"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Email do inquilino
                </label>
                <input
                  type="email"
                  value={tenantEmail}
                  onChange={(e) => setTenantEmail(e.target.value)}
                  className={INPUT_CLASS}
                  placeholder="email@exemplo.com"
                />
              </div>
            </div>
          )}

          {/* Imobiliária */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Imobiliária
            </label>
            <input
              type="text"
              value={agencyName}
              onChange={(e) => setAgencyName(e.target.value)}
              className={INPUT_CLASS}
              placeholder="Nome da imobiliária"
            />
          </div>

          {/* Contrato (condicional) */}
          {status === 'OCCUPIED' && <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Início do contrato
              </label>
              <input
                type="date"
                value={contractStart}
                onChange={(e) => setContractStart(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Término do contrato
              </label>
              <input
                type="date"
                value={contractEnd}
                onChange={(e) => setContractEnd(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>}

          {error && (
            <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-sm rounded-xl px-4 py-3">
              {error}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl text-sm font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-medium py-2.5 rounded-xl transition flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? 'Salvando...' : 'Cadastrar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
