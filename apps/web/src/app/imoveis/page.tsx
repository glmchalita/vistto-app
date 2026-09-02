'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from '@/lib/auth-client'
import { apiFetch } from '@/lib/api'
import { Navbar } from '@/components/Navbar'
import { StatusBadge } from '@/components/StatusBadge'
import { NewPropertyModal } from '@/components/NewPropertyModal'
import { MonthlyFlowChart, MonthlyBucket } from '@/components/MonthlyFlowChart'
import {
  Building2, TrendingUp, Home, Plus,
  ChevronRight, MapPin, Loader2, AlertTriangle, ArrowDownCircle, ArrowUpCircle
} from 'lucide-react'

interface Property {
  id: string
  address: string
  neighborhood: string
  city: string
  state: string
  rentValue: number
  status: 'OCCUPIED' | 'VACANT'
  tenantName: string | null
  agencyName: string | null
  contractEnd: string | null
  _count: { events: number }
  events: Array<{ type: string; description: string; date: string }>
}

interface Summary {
  totalProperties: number
  occupied: number
  vacant: number
  monthlyRent: number
  monthly: MonthlyBucket[]
  totals: { received: number; transferred: number; iptu: number }
  expiringContracts: Array<{ id: string; address: string; contractEnd: string; daysLeft: number }>
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

export default function ImoveisPage() {
  const router = useRouter()
  const { data: session, isPending } = useSession()
  const [properties, setProperties] = useState<Property[]>([])
  const [summary, setSummary] = useState<Summary | null>(null)
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)

  useEffect(() => {
    if (!isPending && !session) router.push('/login')
  }, [session, isPending, router])

  function loadProperties() {
    Promise.all([
      apiFetch<Property[]>('/api/properties').then(setProperties),
      apiFetch<Summary>('/api/properties/summary').then(setSummary),
    ])
      .catch(console.error)
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    if (session) loadProperties()
  }, [session])

  if (isPending || !session) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-brand-600 animate-spin" />
      </div>
    )
  }

  const totalRent = summary?.monthlyRent ?? 0
  const occupied = summary?.occupied ?? 0
  const vacant = summary?.vacant ?? 0

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Navbar userName={session.user.name} />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Minha Carteira</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
              {properties.length} imóvel{properties.length !== 1 ? 'is' : ''} cadastrado{properties.length !== 1 ? 's' : ''}
            </p>
          </div>
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Novo imóvel
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-slate-500 dark:text-slate-400 font-medium">Receita mensal</span>
              <div className="w-9 h-9 rounded-xl bg-brand-50 dark:bg-brand-950 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-brand-600 dark:text-brand-400" />
              </div>
            </div>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{formatCurrency(totalRent)}</p>
            <p className="text-xs text-slate-400 mt-1">imóveis ocupados</p>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-slate-500 dark:text-slate-400 font-medium">Ocupados</span>
              <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950 flex items-center justify-center">
                <Home className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              </div>
            </div>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{occupied}</p>
            <p className="text-xs text-slate-400 mt-1">de {properties.length} imóveis</p>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-slate-500 dark:text-slate-400 font-medium">Vagos</span>
              <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950 flex items-center justify-center">
                <Building2 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              </div>
            </div>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{vacant}</p>
            <p className="text-xs text-slate-400 mt-1">disponível para locação</p>
          </div>
        </div>

        {summary && summary.expiringContracts.length > 0 && (
          <div className="mb-6 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-2xl p-5">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                  {summary.expiringContracts.length} contrato{summary.expiringContracts.length !== 1 ? 's' : ''} exigindo atenção
                </p>
                <div className="mt-2 space-y-1.5">
                  {summary.expiringContracts.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => router.push(`/imoveis/${c.id}`)}
                      className="flex items-center justify-between gap-3 w-full text-left text-xs group"
                    >
                      <span className="text-amber-800 dark:text-amber-300 truncate group-hover:underline">{c.address}</span>
                      <span className="font-semibold text-amber-700 dark:text-amber-400 shrink-0 tabular-nums">
                        {c.daysLeft < 0
                          ? `vencido há ${Math.abs(c.daysLeft)} dia${Math.abs(c.daysLeft) !== 1 ? 's' : ''}`
                          : c.daysLeft === 0
                            ? 'vence hoje'
                            : `vence em ${c.daysLeft} dia${c.daysLeft !== 1 ? 's' : ''}`}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {summary && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-slate-500 dark:text-slate-400 font-medium">Recebido em 12 meses</span>
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950 flex items-center justify-center">
                    <ArrowDownCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                </div>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{formatCurrency(summary.totals.received)}</p>
              </div>
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-slate-500 dark:text-slate-400 font-medium">Repassado em 12 meses</span>
                  <div className="w-9 h-9 rounded-xl bg-brand-50 dark:bg-brand-950 flex items-center justify-center">
                    <ArrowUpCircle className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                  </div>
                </div>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{formatCurrency(summary.totals.transferred)}</p>
              </div>
            </div>

            <div className="mb-8">
              <MonthlyFlowChart data={summary.monthly} />
            </div>
          </>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 text-brand-600 animate-spin" />
          </div>
        ) : (
          <div className="space-y-3">
            {properties.map((property) => (
              <button
                key={property.id}
                onClick={() => router.push(`/imoveis/${property.id}`)}
                className="w-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 text-left hover:border-brand-300 dark:hover:border-brand-700 hover:shadow-sm transition group"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4 flex-1 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 group-hover:bg-brand-50 dark:group-hover:bg-brand-950 transition">
                      <Building2 className="w-5 h-5 text-slate-500 dark:text-slate-400 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-slate-900 dark:text-white text-sm truncate">{property.address}</p>
                        <StatusBadge status={property.status} size="sm" />
                      </div>
                      <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3" />
                        {property.neighborhood} · {property.city}/{property.state}
                      </p>
                      <div className="flex items-center gap-4 mt-3 flex-wrap">
                        <div>
                          <p className="text-xs text-slate-400">Aluguel</p>
                          <p className="text-sm font-semibold text-slate-900 dark:text-white">{formatCurrency(Number(property.rentValue))}</p>
                        </div>
                        {property.tenantName && (
                          <div>
                            <p className="text-xs text-slate-400">Inquilino</p>
                            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{property.tenantName}</p>
                          </div>
                        )}
                        {property.agencyName && (
                          <div>
                            <p className="text-xs text-slate-400">Imobiliária</p>
                            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{property.agencyName}</p>
                          </div>
                        )}
                        <div>
                          <p className="text-xs text-slate-400">Eventos</p>
                          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{property._count.events}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-300 dark:text-slate-600 group-hover:text-brand-500 transition shrink-0 mt-1" />
                </div>
              </button>
            ))}
          </div>
        )}
      </main>

      <NewPropertyModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={() => {
          setModalOpen(false)
          loadProperties()
        }}
      />
    </div>
  )
}
