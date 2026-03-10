import { ArrowDownCircle, ArrowUpCircle, Receipt, FileText, ClipboardCheck, Circle } from 'lucide-react'

export type EventType =
  | 'RENT_RECEIVED'
  | 'TRANSFER_MADE'
  | 'IPTU_PAID'
  | 'CONTRACT_RENEWED'
  | 'INSPECTION'
  | 'OTHER'

export function eventLabel(type: EventType): string {
  const labels: Record<EventType, string> = {
    RENT_RECEIVED: 'Aluguel recebido',
    TRANSFER_MADE: 'Repasse realizado',
    IPTU_PAID: 'IPTU pago',
    CONTRACT_RENEWED: 'Contrato renovado',
    INSPECTION: 'Vistoria',
    OTHER: 'Outro',
  }
  return labels[type] ?? type
}

export function eventColor(type: EventType): string {
  const colors: Record<EventType, string> = {
    RENT_RECEIVED: 'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-950',
    TRANSFER_MADE: 'text-blue-600 bg-blue-50 dark:text-blue-400 dark:bg-blue-950',
    IPTU_PAID: 'text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-950',
    CONTRACT_RENEWED: 'text-purple-600 bg-purple-50 dark:text-purple-400 dark:bg-purple-950',
    INSPECTION: 'text-slate-600 bg-slate-100 dark:text-slate-400 dark:bg-slate-800',
    OTHER: 'text-slate-500 bg-slate-50 dark:text-slate-400 dark:bg-slate-800',
  }
  return colors[type] ?? 'text-slate-500 bg-slate-50 dark:text-slate-400 dark:bg-slate-800'
}

export function EventIcon({ type, className }: { type: EventType; className?: string }) {
  const props = { className: className ?? 'w-4 h-4' }
  switch (type) {
    case 'RENT_RECEIVED': return <ArrowDownCircle {...props} />
    case 'TRANSFER_MADE': return <ArrowUpCircle {...props} />
    case 'IPTU_PAID':     return <Receipt {...props} />
    case 'CONTRACT_RENEWED': return <FileText {...props} />
    case 'INSPECTION':    return <ClipboardCheck {...props} />
    default:              return <Circle {...props} />
  }
}
