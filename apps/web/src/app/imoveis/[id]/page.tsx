'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useSession } from '@/lib/auth-client'
import { apiFetch } from '@/lib/api'
import { Navbar } from '@/components/Navbar'
import { StatusBadge } from '@/components/StatusBadge'
import { EventIcon, eventLabel, eventColor, EventType } from '@/components/EventBadge'
import { NewEventModal } from '@/components/NewEventModal'
import { DocumentsCard } from '@/components/DocumentsCard'
import { EditPropertyModal } from '@/components/EditPropertyModal'
import {
  ArrowLeft, MapPin, User, Building2,
  Calendar, Plus, Loader2, DollarSign, Pencil, Trash2
} from 'lucide-react'

interface Event {
  id: string
  type: EventType
  description: string
  amount: number | null
  date: string
}

interface Property {
  id: string
  address: string
  neighborhood: string
  city: string
  state: string
  rentValue: number
  status: 'OCCUPIED' | 'VACANT'
  tenantName: string | null
  tenantEmail: string | null
  agencyName: string | null
  contractStart: string | null
  contractEnd: string | null
  events: Event[]
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('pt-BR', {
    day: '2-digit', month: 'short', year: 'numeric',
  })
}

function InfoItem({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <p className="text-xs text-slate-400 font-medium">{label}</p>
      <div className="flex items-center gap-1.5 text-sm text-slate-800 dark:text-slate-200 font-medium">
        {icon}
        {value}
      </div>
    </div>
  )
}

export default function PropertyDetailPage() {
  const router = useRouter()
  const params = useParams()
  const { data: session, isPending } = useSession()
  const [property, setProperty] = useState<Property | null>(null)
  const [loading, setLoading] = useState(true)
  const [eventModalOpen, setEventModalOpen] = useState(false)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [deletingEventId, setDeletingEventId] = useState<string | null>(null)

  useEffect(() => {
    if (!isPending && !session) router.push('/login')
  }, [session, isPending, router])

  function loadProperty() {
    return apiFetch<Property>(`/api/properties/${params.id}`)
      .then(setProperty)
      .catch(() => router.push('/imoveis'))
      .finally(() => setLoading(false))
  }

  async function handleDeleteProperty() {
    if (!property) return
    if (!confirm(`Excluir "${property.address}"? Todos os eventos e documentos deste imovel serao removidos. Esta acao nao pode ser desfeita.`)) return
    try {
      await apiFetch(`/api/properties/${property.id}`, { method: 'DELETE' })
      router.push('/imoveis')
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Nao foi possivel excluir o imovel.')
    }
  }

  async function handleDeleteEvent(eventId: string) {
    if (!property) return
    if (!confirm('Excluir este evento da linha do tempo?')) return
    setDeletingEventId(eventId)
    try {
      await apiFetch(`/api/properties/${property.id}/events/${eventId}`, { method: 'DELETE' })
      await loadProperty()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Nao foi possivel excluir o evento.')
    } finally {
      setDeletingEventId(null)
    }
  }

  useEffect(() => {
    if (session && params.id) loadProperty()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, params.id, router])

  if (isPending || !session || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-brand-600 animate-spin" />
      </div>
    )
  }

  if (!property) return null

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Navbar userName={session.user.name} />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <button
          onClick={() => router.push('/imoveis')}
          className="inline-flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 mb-6 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar para a carteira
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-brand-50 dark:bg-brand-950 flex items-center justify-center">
                  <Building2 className="w-6 h-6 text-brand-600 dark:text-brand-400" />
                </div>
                <StatusBadge status={property.status} />
              </div>
              <h1 className="font-bold text-slate-900 dark:text-white text-base leading-snug mb-1">{property.address}</h1>
              <p className="text-sm text-slate-400 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                {property.neighborhood} · {property.city}/{property.state}
              </p>
              <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800">
                <p className="text-xs text-slate-400 mb-1">Aluguel mensal</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{formatCurrency(Number(property.rentValue))}</p>
              </div>

              <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800 flex gap-2">
                <button
                  onClick={() => setEditModalOpen(true)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 px-3 py-2 rounded-lg transition"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Editar
                </button>
                <button
                  onClick={handleDeleteProperty}
                  className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900 hover:bg-red-50 dark:hover:bg-red-950/50 px-3 py-2 rounded-lg transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Excluir
                </button>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Detalhes</h2>
              {property.tenantName && <InfoItem label="Inquilino" value={property.tenantName} icon={<User className="w-3.5 h-3.5 text-slate-400" />} />}
              {property.agencyName && <InfoItem label="Imobiliária" value={property.agencyName} icon={<Building2 className="w-3.5 h-3.5 text-slate-400" />} />}
              {property.contractStart && <InfoItem label="Início do contrato" value={formatDate(property.contractStart)} icon={<Calendar className="w-3.5 h-3.5 text-slate-400" />} />}
              {property.contractEnd && <InfoItem label="Término do contrato" value={formatDate(property.contractEnd)} icon={<Calendar className="w-3.5 h-3.5 text-slate-400" />} />}
            </div>
          </div>

          <div className="lg:col-span-2">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-semibold text-slate-900 dark:text-white">Linha do Tempo</h2>
                <button
                  onClick={() => setEventModalOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 bg-brand-50 dark:bg-brand-950 hover:bg-brand-100 dark:hover:bg-brand-900 px-3 py-1.5 rounded-lg transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Novo evento
                </button>
              </div>

              {property.events.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto mb-3">
                    <Calendar className="w-6 h-6 text-slate-400" />
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Nenhum evento registrado</p>
                  <p className="text-xs text-slate-400 mt-1">Adicione o primeiro evento acima</p>
                </div>
              ) : (
                <div className="relative">
                  <div className="absolute left-5 top-0 bottom-0 w-px bg-slate-100 dark:bg-slate-800" />
                  <div className="space-y-4">
                    {property.events.map((event) => {
                      const colorClass = eventColor(event.type)
                      return (
                        <div key={event.id} className="flex gap-4 relative">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 z-10 ${colorClass}`}>
                            <EventIcon type={event.type} className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0 bg-slate-50 dark:bg-slate-800 rounded-xl p-4 border border-slate-100 dark:border-slate-700">
                            <div className="flex items-start justify-between gap-2 flex-wrap">
                              <div>
                                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{eventLabel(event.type)}</p>
                                <p className="text-sm text-slate-800 dark:text-slate-200 mt-0.5">{event.description}</p>
                              </div>
                              {event.amount != null && (
                                <div className="flex items-center gap-1 text-sm font-bold text-slate-900 dark:text-white shrink-0">
                                  <DollarSign className="w-3.5 h-3.5 text-slate-400" />
                                  {formatCurrency(Number(event.amount))}
                                </div>
                              )}
                            </div>
                            <div className="flex items-center justify-between mt-2">
                              <p className="text-xs text-slate-400">{formatDate(event.date)}</p>
                              <button
                                onClick={() => handleDeleteEvent(event.id)}
                                disabled={deletingEventId === event.id}
                                className="p-1 rounded text-slate-300 dark:text-slate-600 hover:text-red-600 dark:hover:text-red-400 disabled:opacity-50 transition"
                                aria-label="Excluir evento"
                              >
                                {deletingEventId === event.id
                                  ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  : <Trash2 className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6">
              <DocumentsCard propertyId={property.id} />
            </div>
          </div>
        </div>
      </main>

      <EditPropertyModal
        open={editModalOpen}
        property={property}
        onClose={() => setEditModalOpen(false)}
        onSaved={() => {
          setEditModalOpen(false)
          loadProperty()
        }}
      />

      <NewEventModal
        open={eventModalOpen}
        propertyId={property.id}
        onClose={() => setEventModalOpen(false)}
        onCreated={() => {
          setEventModalOpen(false)
          loadProperty()
        }}
      />
    </div>
  )
}
