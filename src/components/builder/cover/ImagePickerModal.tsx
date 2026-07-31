import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, Image as ImageIcon, Link2, Loader2, Search, Upload, X } from 'lucide-react'
import { isMediaProxyUrl } from '../../../api/mediaApi'
import {
  DEMO_IMAGE_LINKS,
  GUARANTEED_DEMO_IMAGE_URL,
  isHttpUrl,
  loadDisplayableImage,
  resolveImageFromUrl,
  searchUnsplashImages,
  type PickerImage,
} from './unsplashSearch'

type ImagePickerTab = 'unsplash' | 'link' | 'uploads'
type LinkPreviewStatus = 'idle' | 'checking' | 'extracting' | 'ok' | 'fail'

type ImagePickerModalProps = {
  open: boolean
  onClose: () => void
  onSelect: (imageUrl: string) => void
  title?: string
}

type UploadState = {
  file: File
  previewUrl: string
  progress: number
  status: 'uploading' | 'done'
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('Lecture impossible'))
    }
    reader.onerror = () => reject(reader.error ?? new Error('Lecture impossible'))
    reader.readAsDataURL(file)
  })
}

async function persistableImageUrl(url: string): Promise<string | null> {
  if (url.startsWith('data:image/')) return url
  const loaded = await loadDisplayableImage(url)
  if (!loaded.ok) return null
  if (!isMediaProxyUrl(loaded.displayUrl)) {
    return loaded.displayUrl
  }
  try {
    const response = await fetch(loaded.displayUrl, { credentials: 'include' })
    if (!response.ok) return null
    const blob = await response.blob()
    if (!blob.type.startsWith('image/')) return null
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => {
        if (typeof reader.result === 'string') resolve(reader.result)
        else reject(new Error('Lecture impossible'))
      }
      reader.onerror = () => reject(reader.error ?? new Error('Lecture impossible'))
      reader.readAsDataURL(blob)
    })
  } catch {
    return null
  }
}

export function ImagePickerModal({
  open,
  onClose,
  onSelect,
  title = 'Choisir une image',
}: ImagePickerModalProps) {
  const titleId = useId()
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const uploadTimersRef = useRef<number[]>([])
  const uploadAbortRef = useRef(false)
  const linkVerifySeq = useRef(0)

  const [tab, setTab] = useState<ImagePickerTab>('unsplash')
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [images, setImages] = useState<PickerImage[]>([])
  const [loading, setLoading] = useState(false)
  const [linkUrl, setLinkUrl] = useState('')
  const [debouncedLinkUrl, setDebouncedLinkUrl] = useState('')
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [linkPreviewStatus, setLinkPreviewStatus] = useState<LinkPreviewStatus>('idle')
  const [linkHint, setLinkHint] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [upload, setUpload] = useState<UploadState | null>(null)

  const clearUploadTimers = useCallback(() => {
    for (const id of uploadTimersRef.current) window.clearTimeout(id)
    uploadTimersRef.current = []
  }, [])

  const resetUpload = useCallback(() => {
    clearUploadTimers()
    uploadAbortRef.current = true
    setUpload((current) => {
      if (current?.previewUrl) URL.revokeObjectURL(current.previewUrl)
      return null
    })
  }, [clearUploadTimers])

  useEffect(() => {
    if (!open) return
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, open])

  useEffect(() => {
    if (!open) {
      setTab('unsplash')
      setQuery('')
      setDebouncedQuery('')
      setLinkUrl('')
      setDebouncedLinkUrl('')
      setPreviewUrl(null)
      setLinkPreviewStatus('idle')
      setLinkHint(null)
      setDragOver(false)
      resetUpload()
    }
  }, [open, resetUpload])

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query), 280)
    return () => window.clearTimeout(timer)
  }, [query])

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedLinkUrl(linkUrl.trim()), 450)
    return () => window.clearTimeout(timer)
  }, [linkUrl])

  useEffect(() => {
    if (!open || tab !== 'unsplash') return
    let cancelled = false
    setLoading(true)
    void searchUnsplashImages(debouncedQuery)
      .then((results) => {
        if (!cancelled) setImages(results)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [debouncedQuery, open, tab])

  const runSmartResolve = useCallback(async (raw: string, seq: number) => {
    const trimmed = raw.trim()
    if (!trimmed) {
      setLinkPreviewStatus('idle')
      setPreviewUrl(null)
      setLinkHint(null)
      return
    }
    // Ne jamais traiter une URL proxy comme saisie utilisateur.
    if (isMediaProxyUrl(trimmed) || trimmed.startsWith('/api/') || trimmed.startsWith('/v1/')) {
      setLinkPreviewStatus('fail')
      setPreviewUrl(null)
      setLinkHint('Collez le lien http(s) d’origine de l’image (pas une URL de proxy).')
      return
    }
    if (!isHttpUrl(trimmed)) {
      setLinkPreviewStatus('fail')
      setPreviewUrl(null)
      setLinkHint('URL invalide. Utilisez un lien http(s).')
      return
    }

    setLinkPreviewStatus('checking')
    setLinkHint(null)

    const result = await resolveImageFromUrl(trimmed, (phase) => {
      if (seq !== linkVerifySeq.current) return
      if (phase === 'extracting') {
        setLinkPreviewStatus('extracting')
        setLinkHint("Extraction de l'image depuis la page...")
      } else if (phase === 'fallback') {
        setLinkHint('Recherche d’une image de secours…')
      } else {
        setLinkPreviewStatus('checking')
      }
    })

    if (seq !== linkVerifySeq.current) return

    if (result.ok && result.displayUrl) {
      setPreviewUrl(result.displayUrl)
      // Remplacer l’input seulement si on a extrait une autre URL http(s) (og:image), jamais un proxy.
      if (
        result.url &&
        result.url !== trimmed &&
        isHttpUrl(result.url) &&
        !isMediaProxyUrl(result.url)
      ) {
        setLinkUrl(result.url)
        setDebouncedLinkUrl(result.url)
      }
      setLinkPreviewStatus('ok')
      setLinkHint(
        result.source === 'fallback'
          ? result.message ?? 'Image de secours proposée à partir du lien.'
          : result.source === 'og'
            ? 'Image extraite depuis la page (og:image).'
            : isMediaProxyUrl(result.displayUrl)
              ? 'Aperçu via proxy (hotlink distant bloqué).'
              : null,
      )
      return
    }

    setPreviewUrl(null)
    setLinkPreviewStatus('fail')
    setLinkHint(
      result.message ??
        "Impossible de prévisualiser l’image directement. Assurez-vous d’utiliser le lien direct vers l’image (clic droit > Copier l’adresse de l’image).",
    )
  }, [])

  useEffect(() => {
    if (!open || tab !== 'link') return
    const seq = ++linkVerifySeq.current
    void runSmartResolve(debouncedLinkUrl, seq)
  }, [debouncedLinkUrl, open, runSmartResolve, tab])

  function selectImage(url: string) {
    void (async () => {
      const persisted = await persistableImageUrl(url)
      if (!persisted) {
        setLinkPreviewStatus('fail')
        setPreviewUrl(null)
        setLinkHint('Impossible de charger cette image. Essayez une image de démonstration.')
        return
      }
      onSelect(persisted)
      onClose()
    })()
  }

  function applyDemo(url: string = GUARANTEED_DEMO_IMAGE_URL) {
    linkVerifySeq.current += 1
    setLinkUrl(url)
    setDebouncedLinkUrl(url)
    setPreviewUrl(url)
    setLinkPreviewStatus('ok')
    setLinkHint(null)
  }

  function startUpload(file: File) {
    if (!file.type.startsWith('image/')) return
    clearUploadTimers()
    uploadAbortRef.current = false
    setUpload((current) => {
      if (current?.previewUrl) URL.revokeObjectURL(current.previewUrl)
      return null
    })

    const objectUrl = URL.createObjectURL(file)
    setUpload({ file, previewUrl: objectUrl, progress: 0, status: 'uploading' })
    setTab('uploads')

    const schedule = (ms: number, fn: () => void) => {
      const id = window.setTimeout(fn, ms)
      uploadTimersRef.current.push(id)
    }

    schedule(180, () => {
      if (uploadAbortRef.current) return
      setUpload((current) => (current ? { ...current, progress: 28 } : null))
    })
    schedule(520, () => {
      if (uploadAbortRef.current) return
      setUpload((current) => (current ? { ...current, progress: 62 } : null))
    })
    schedule(920, () => {
      if (uploadAbortRef.current) return
      setUpload((current) => (current ? { ...current, progress: 85 } : null))
    })
    schedule(1400, () => {
      if (uploadAbortRef.current) return
      setUpload((current) =>
        current ? { ...current, progress: 100, status: 'done' } : null,
      )
    })
    schedule(1850, () => {
      if (uploadAbortRef.current) return
      void fileToDataUrl(file)
        .then((dataUrl) => {
          if (uploadAbortRef.current) return
          selectImage(dataUrl)
        })
        .catch(() => {
          if (uploadAbortRef.current) return
          selectImage(objectUrl)
        })
    })
  }

  function cancelUpload() {
    resetUpload()
  }

  if (!open) return null

  const tabs: Array<{ id: ImagePickerTab; label: string; icon: typeof Search }> = [
    { id: 'unsplash', label: 'Unsplash', icon: ImageIcon },
    { id: 'link', label: 'Lien', icon: Link2 },
    { id: 'uploads', label: 'Importations', icon: Upload },
  ]

  const canSetLink =
    linkPreviewStatus === 'ok' &&
    Boolean(previewUrl) &&
    isHttpUrl(linkUrl.trim()) &&
    !isMediaProxyUrl(linkUrl.trim())
  const isResolving = linkPreviewStatus === 'checking' || linkPreviewStatus === 'extracting'

  return createPortal(
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-900/45 p-4">
      <button type="button" className="absolute inset-0 cursor-default" aria-label="Fermer" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[min(720px,90vh)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
          <h2 id={titleId} className="text-base font-bold text-zinc-900">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-slate-100 hover:text-zinc-700"
            aria-label="Fermer"
          >
            <X size={18} />
          </button>
        </header>

        <div className="flex gap-1 border-b border-slate-100 px-3 pt-2">
          {tabs.map((item) => {
            const Icon = item.icon
            const active = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-t-lg px-3 py-2 text-sm font-semibold transition ${
                  active
                    ? 'border-b-2 border-[#2563eb] text-[#2563eb]'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon size={15} strokeWidth={2} />
                {item.label}
              </button>
            )
          })}
        </div>

        <div className="min-h-0 flex-1 overflow-hidden">
          {tab === 'unsplash' ? (
            <div className="flex h-full min-h-[420px] flex-col">
              <div className="shrink-0 px-4 pt-3">
                <label className="relative block">
                  <Search
                    size={16}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Rechercher des images..."
                    className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-slate-400"
                  />
                </label>
              </div>

              <div className="mt-3 max-h-[360px] min-h-[280px] overflow-y-auto px-4 pb-3">
                {loading ? (
                  <div className="flex h-48 items-center justify-center gap-2 text-sm text-slate-500">
                    <Loader2 size={18} className="animate-spin" />
                    Chargement…
                  </div>
                ) : images.length === 0 ? (
                  <p className="py-16 text-center text-sm text-slate-500">Aucune image trouvée.</p>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    {images.map((image) => (
                      <button
                        key={image.id}
                        type="button"
                        onClick={() => selectImage(image.url)}
                        className="group relative aspect-[4/3] overflow-hidden rounded-lg bg-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563eb]"
                        title={image.alt}
                      >
                        <img
                          src={image.thumb}
                          alt={image.alt}
                          className="h-full w-full object-cover transition group-hover:scale-[1.03]"
                          loading="lazy"
                          referrerPolicy="no-referrer"
                        />
                        <span className="pointer-events-none absolute inset-0 bg-black/0 transition group-hover:bg-black/20" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <p className="shrink-0 border-t border-slate-100 px-4 py-2.5 text-center text-xs text-slate-400">
                Images par Unsplash
              </p>
            </div>
          ) : null}

          {tab === 'link' ? (
            <div className="flex min-h-[400px] flex-col px-4 py-4">
              <input
                value={linkUrl}
                onChange={(event) => {
                  setLinkUrl(event.target.value)
                  setPreviewUrl(null)
                  setLinkHint(null)
                  if (!event.target.value.trim()) setLinkPreviewStatus('idle')
                }}
                onBlur={() => {
                  const seq = ++linkVerifySeq.current
                  void runSmartResolve(linkUrl, seq)
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && canSetLink && linkPreviewStatus === 'ok' && previewUrl) {
                    event.preventDefault()
                    selectImage(previewUrl)
                  }
                }}
                placeholder="https://exemple.com/image.png"
                className={`w-full rounded-xl border px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-slate-400 ${
                  linkPreviewStatus === 'fail' ? 'border-amber-300' : 'border-slate-200'
                }`}
              />
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                Astuce : Faites un clic droit sur une image du web et choisissez « Copier l’adresse de
                l’image ».
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                {DEMO_IMAGE_LINKS.map((demo) => (
                  <button
                    key={demo.label}
                    type="button"
                    onClick={() => applyDemo(demo.url)}
                    className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-white"
                  >
                    {demo.label}
                  </button>
                ))}
              </div>

              <div className="mt-4 min-h-[148px]">
                {!linkUrl.trim() || linkPreviewStatus === 'idle' ? (
                  <div className="flex h-[148px] items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-400">
                    Aperçu de l’image
                  </div>
                ) : isResolving ? (
                  <div className="flex h-[148px] flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 text-center text-sm text-slate-500">
                    <Loader2 size={18} className="animate-spin" />
                    {linkPreviewStatus === 'extracting'
                      ? "Extraction de l'image depuis la page..."
                      : 'Vérification du lien…'}
                  </div>
                ) : linkPreviewStatus === 'ok' && previewUrl ? (
                  <div className="relative overflow-hidden rounded-xl border border-emerald-200 bg-white p-3">
                    <span className="absolute right-3 top-3 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm">
                      <Check size={16} strokeWidth={2.5} />
                    </span>
                    <img
                      src={previewUrl}
                      alt="Aperçu"
                      className="mx-auto max-h-36 max-w-full rounded-lg object-contain"
                      referrerPolicy="no-referrer"
                      onError={() => {
                        setPreviewUrl(null)
                        setLinkPreviewStatus('fail')
                        setLinkHint(
                          'Impossible de prévisualiser cette image (CORS ou lien invalide). Utilisez une image de démonstration ou un hotlink Unsplash.',
                        )
                      }}
                    />
                    {linkHint ? (
                      <p className="mt-2 text-center text-[11px] text-emerald-700">{linkHint}</p>
                    ) : null}
                  </div>
                ) : (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-3">
                    <p className="text-sm leading-relaxed text-amber-900">
                      {linkHint ??
                        "Impossible de prévisualiser l’image directement. Assurez-vous d’utiliser le lien direct vers l’image."}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={!linkUrl.trim() || !isHttpUrl(linkUrl.trim())}
                        onClick={() => selectImage(linkUrl.trim())}
                        className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-40"
                      >
                        Essayer de charger quand même
                      </button>
                      <button
                        type="button"
                        onClick={() => applyDemo(GUARANTEED_DEMO_IMAGE_URL)}
                        className="rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-900"
                      >
                        Utiliser une image de démonstration
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-auto flex justify-end border-t border-slate-100 pt-4">
                <button
                  type="button"
                  disabled={!canSetLink || isResolving}
                  onClick={() => {
                    // Persiste depuis l’aperçu (proxy → data URL) ou le hotlink d’origine.
                    const source = previewUrl || linkUrl.trim()
                    if (source) selectImage(source)
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-zinc-800 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {isResolving ? <Loader2 size={16} className="animate-spin" /> : null}
                  Définir l&apos;image
                </button>
              </div>
            </div>
          ) : null}

          {tab === 'uploads' ? (
            <div className="flex min-h-[360px] flex-col px-4 py-4">
              {upload ? (
                <button
                  type="button"
                  onClick={cancelUpload}
                  className="relative h-56 w-full overflow-hidden rounded-xl border border-dashed border-slate-300 text-left shadow-sm"
                >
                  <img
                    src={upload.previewUrl}
                    alt={upload.file.name}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/75 via-black/35 to-transparent" />
                  <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3.5">
                    <p className="min-w-0 flex-1 truncate text-sm font-semibold text-white drop-shadow">
                      [image] - {upload.file.name}
                    </p>
                    <div className="flex shrink-0 items-start gap-2 text-right text-white">
                      <Loader2
                        size={16}
                        className={`mt-0.5 ${upload.status === 'uploading' ? 'animate-spin text-white' : 'text-white/70'}`}
                      />
                      <div>
                        <p className="text-sm font-semibold leading-tight">
                          {upload.status === 'done'
                            ? 'Téléversement terminé'
                            : `Téléversement ${upload.progress}%`}
                        </p>
                        <p className="mt-0.5 text-[11px] font-medium text-white/80">
                          cliquer pour annuler
                        </p>
                      </div>
                    </div>
                  </div>
                </button>
              ) : (
                <button
                  type="button"
                  onDragOver={(event) => {
                    event.preventDefault()
                    setDragOver(true)
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(event) => {
                    event.preventDefault()
                    setDragOver(false)
                    const file = event.dataTransfer.files?.[0]
                    if (file) startUpload(file)
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-16 transition ${
                    dragOver
                      ? 'border-[#2563eb] bg-blue-50'
                      : 'border-slate-300 bg-slate-50 hover:border-slate-400 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-slate-500 shadow-sm">
                    <Upload size={22} />
                  </span>
                  <span className="text-sm font-semibold text-slate-700">
                    Glisser-déposer un fichier ou parcourir
                  </span>
                  <span className="text-xs text-slate-400">PNG, JPG, GIF, WebP</span>
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) startUpload(file)
                  event.target.value = ''
                }}
              />
            </div>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  )
}
