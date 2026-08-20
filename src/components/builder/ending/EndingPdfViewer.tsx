import { useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Download, FileText } from 'lucide-react'

import { absoluteMediaUrl } from '../../../api/mediaApi'

type EndingPdfViewerProps = {
  src?: string
  maxHeight?: number
  /** Nom de fichier affiché (upload). */
  fileName?: string
  className?: string
}

type PdfLoadState = {
  blobUrl: string | null
  totalPages: number | null
  error: string | null
  loading: boolean
}

/** Estime le nombre de pages (heuristique, sans pdf.js). */
function estimatePdfPageCount(buffer: ArrayBuffer): number {
  const text = new TextDecoder('latin1').decode(buffer)
  const countMatch = text.match(/\/Count\s+(\d+)/)
  if (countMatch) {
    const n = Number.parseInt(countMatch[1], 10)
    if (Number.isFinite(n) && n > 0) return Math.min(n, 9999)
  }
  const pages = text.match(/\/Type\s*\/Page\b/g)
  if (pages && pages.length > 0) return Math.min(pages.length, 9999)
  return 1
}

/**
 * Lecteur PDF style Fillout : barre (précédent / suivant / télécharger + « Page X sur Y »)
 * + iframe. Les PDF same-origin sont chargés en blob pour contourner
 * X-Frame-Options / frame-ancestors trop stricts sur /api/v1/media/files.
 */
export function EndingPdfViewer({
  src,
  maxHeight = 400,
  fileName,
  className = '',
}: EndingPdfViewerProps) {
  const height = maxHeight > 0 ? maxHeight : 400
  const resolved = useMemo(() => {
    const raw = src?.trim()
    if (!raw) return ''
    return absoluteMediaUrl(raw)
  }, [src])

  const [page, setPage] = useState(1)
  const [load, setLoad] = useState<PdfLoadState>({
    blobUrl: null,
    totalPages: null,
    error: null,
    loading: false,
  })

  useEffect(() => {
    setPage(1)
    setLoad({ blobUrl: null, totalPages: null, error: null, loading: Boolean(resolved) })
    if (!resolved) return

    let cancelled = false
    let objectUrl: string | null = null

    async function loadPdf() {
      try {
        // 1) Tentative fetch → blob (fiable pour médias same-origin + cookies).
        const response = await fetch(resolved, { credentials: 'include' })
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`)
        }
        const buffer = await response.arrayBuffer()
        if (cancelled) return
        const totalPages = estimatePdfPageCount(buffer)
        const blob = new Blob([buffer], { type: 'application/pdf' })
        objectUrl = URL.createObjectURL(blob)
        setLoad({ blobUrl: objectUrl, totalPages, error: null, loading: false })
      } catch {
        if (cancelled) return
        // 2) Fallback : URL directe (liens externes CORS-friendly / CDN).
        setLoad({
          blobUrl: null,
          totalPages: null,
          error: null,
          loading: false,
        })
      }
    }

    void loadPdf()

    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [resolved])

  const viewerSrc = load.blobUrl || resolved
  const iframeSrc = viewerSrc
    ? `${viewerSrc}#page=${page}&toolbar=0&navpanes=0&scrollbar=0`
    : ''

  const totalPages = load.totalPages
  const canPrev = page > 1
  const canNext = totalPages == null ? true : page < totalPages

  if (!resolved) {
    return (
      <div
        className={`flex flex-col overflow-hidden rounded-xl border border-dashed border-slate-300 bg-slate-50 ${className}`}
        style={{ height }}
      >
        <div className="flex items-center justify-between gap-2 bg-slate-800/90 px-3 py-2 text-white">
          <div className="flex items-center gap-1 opacity-50">
            <ChevronLeft size={16} strokeWidth={2} aria-hidden />
            <ChevronRight size={16} strokeWidth={2} aria-hidden />
            <Download size={16} strokeWidth={2} aria-hidden />
          </div>
          <span className="text-xs font-medium">Page 1 sur 1</span>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-4 text-center">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-100 text-violet-600">
            <FileText size={20} strokeWidth={2} aria-hidden />
          </span>
          <p className="text-sm font-medium text-slate-600">Ajoutez un PDF</p>
          <p className="text-xs text-slate-400">
            Téléversez un fichier ou collez un lien dans les paramètres
            {fileName ? ` (${fileName})` : ''}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-xl bg-slate-900/80 shadow-sm ring-1 ring-black/10 ${className}`}
      style={{ height }}
    >
      <div className="flex shrink-0 items-center justify-between gap-2 bg-black/35 px-2.5 py-1.5 text-white">
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            disabled={!canPrev}
            aria-label="Page précédente"
            onClick={(event) => {
              event.stopPropagation()
              setPage((p) => Math.max(1, p - 1))
            }}
            className="rounded p-1.5 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronLeft size={16} strokeWidth={2} aria-hidden />
          </button>
          <button
            type="button"
            disabled={!canNext}
            aria-label="Page suivante"
            onClick={(event) => {
              event.stopPropagation()
              setPage((p) => (totalPages != null ? Math.min(totalPages, p + 1) : p + 1))
            }}
            className="rounded p-1.5 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronRight size={16} strokeWidth={2} aria-hidden />
          </button>
          <a
            href={load.blobUrl || resolved}
            download={fileName || 'document.pdf'}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Télécharger le PDF"
            onClick={(event) => event.stopPropagation()}
            className="rounded p-1.5 transition hover:bg-white/10"
          >
            <Download size={16} strokeWidth={2} aria-hidden />
          </a>
        </div>
        <span className="pr-1 text-xs font-medium tabular-nums">
          {load.loading
            ? 'Chargement…'
            : totalPages != null
              ? `Page ${page} sur ${totalPages}`
              : `Page ${page}`}
        </span>
      </div>
      {load.loading ? (
        <div className="flex flex-1 items-center justify-center bg-slate-100 text-sm text-slate-500">
          Chargement du PDF…
        </div>
      ) : (
        <iframe
          key={`${viewerSrc}-${page}`}
          title={fileName || 'Lecteur de PDF'}
          src={iframeSrc}
          className="min-h-0 w-full flex-1 border-0 bg-white"
        />
      )}
    </div>
  )
}
