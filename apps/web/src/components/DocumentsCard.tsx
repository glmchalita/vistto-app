'use client'

import { useEffect, useRef, useState } from 'react'
import { apiFetch, apiUpload } from '@/lib/api'
import { FileText, Upload, Download, Trash2, Loader2, ShieldAlert } from 'lucide-react'

interface Document {
  id: string
  name: string
  contentType: string
  size: number
  createdAt: string
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('pt-BR', {
    day: '2-digit', month: 'short', year: 'numeric',
  })
}

export function DocumentsCard({ propertyId }: { propertyId: string }) {
  const [documents, setDocuments] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  // The vault is the only feature that needs R2; when it is not configured the
  // API answers 503 and the card degrades into an explanatory notice.
  const [unavailable, setUnavailable] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  async function load() {
    try {
      const data = await apiFetch<Document[]>(`/api/properties/${propertyId}/documents`)
      setDocuments(data)
      setUnavailable(false)
    } catch (err) {
      const message = err instanceof Error ? err.message : ''
      if (message.includes('Cofre digital indisponivel')) setUnavailable(true)
      else setError(message || 'Nao foi possivel carregar os documentos.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertyId])

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setError(null)
    try {
      await apiUpload<Document>(`/api/properties/${propertyId}/documents`, file)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha no upload.')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  async function handleDownload(doc: Document) {
    setBusyId(doc.id)
    setError(null)
    try {
      const { url } = await apiFetch<{ url: string }>(`/api/documents/${doc.id}/download`)
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao gerar o link.')
    } finally {
      setBusyId(null)
    }
  }

  async function handleDelete(doc: Document) {
    if (!confirm(`Excluir "${doc.name}" do cofre? Esta acao nao pode ser desfeita.`)) return
    setBusyId(doc.id)
    setError(null)
    try {
      await apiFetch(`/api/documents/${doc.id}`, { method: 'DELETE' })
      setDocuments((prev) => prev.filter((d) => d.id !== doc.id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao excluir.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="font-semibold text-slate-900 dark:text-white">Cofre Digital</h2>
          <p className="text-xs text-slate-400 mt-0.5">Contratos e documentos em PDF</p>
        </div>
        {!unavailable && (
          <>
            <input
              ref={inputRef}
              type="file"
              accept="application/pdf"
              onChange={handleFile}
              className="hidden"
            />
            <button
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 bg-brand-50 dark:bg-brand-950 hover:bg-brand-100 dark:hover:bg-brand-900 disabled:opacity-60 px-3 py-1.5 rounded-lg transition"
            >
              {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              {uploading ? 'Enviando...' : 'Enviar PDF'}
            </button>
          </>
        )}
      </div>

      {unavailable ? (
        <div className="flex items-start gap-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-xl p-4">
          <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">Cofre indisponivel</p>
            <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">
              As credenciais do Cloudflare R2 ainda nao foram configuradas no servidor.
            </p>
          </div>
        </div>
      ) : loading ? (
        <div className="flex items-center justify-center py-10">
          <Loader2 className="w-5 h-5 text-brand-600 animate-spin" />
        </div>
      ) : documents.length === 0 ? (
        <div className="text-center py-10">
          <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto mb-3">
            <FileText className="w-6 h-6 text-slate-400" />
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Nenhum documento guardado</p>
          <p className="text-xs text-slate-400 mt-1">Envie o contrato de locacao em PDF</p>
        </div>
      ) : (
        <div className="space-y-2">
          {documents.map((doc) => (
            <div
              key={doc.id}
              className="flex items-center gap-3 bg-slate-50 dark:bg-slate-800 rounded-xl p-3 border border-slate-100 dark:border-slate-700"
            >
              <div className="w-9 h-9 rounded-lg bg-red-50 dark:bg-red-950 flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4 text-red-600 dark:text-red-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">{doc.name}</p>
                <p className="text-xs text-slate-400">
                  {formatSize(doc.size)} · {formatDate(doc.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => handleDownload(doc)}
                  disabled={busyId === doc.id}
                  className="p-2 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-50 transition"
                  aria-label={`Baixar ${doc.name}`}
                >
                  {busyId === doc.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => handleDelete(doc)}
                  disabled={busyId === doc.id}
                  className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-50 transition"
                  aria-label={`Excluir ${doc.name}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {error && (
        <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/50 px-3 py-2 rounded-lg mt-3">
          {error}
        </p>
      )}
    </div>
  )
}
