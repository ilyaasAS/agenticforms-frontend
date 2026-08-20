import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, FolderUp, Image as ImageIcon, Link2, Loader2, Search, Upload, X } from 'lucide-react'
import {
  absoluteMediaUrl,
  isMediaFileUrl,
  isMediaProxyUrl,
  sanitizeStoredImageUrl,
  uploadMediaFile,
} from '../../../api/mediaApi'
import { isOversizedDataUrl } from './coverButtonText'
import {
  DEMO_IMAGE_LINKS,
  GUARANTEED_DEMO_IMAGE_URL,
  isHttpUrl,
  loadDisplayableImage,
  resolveImageFromUrl,
} from './unsplashSearch'
import { UnsplashPicker } from './UnsplashPicker'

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

type GalleryImage = {
  id: string
  url: string
  name: string
  importedByYou: boolean
  createdAt: number
}

const GALLERY_STORAGE_KEY = 'agenticforms.imageGallery.v1'

const MAX_UPLOAD_BYTES = 5_000_000

function readGalleryFromStorage(): GalleryImage[] {
  try {
    const raw = localStorage.getItem(GALLERY_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as GalleryImage[]
    if (!Array.isArray(parsed)) return []
    const cleaned = parsed
      .filter((item) => item && typeof item.url === 'string' && item.url.length > 0)
      .map((item) => ({
        ...item,
        url: sanitizeStoredImageUrl(item.url),
      }))
      .filter((item) => item.url.length > 0 && !item.url.startsWith('blob:'))
    // Réécrire si nettoyage a raccourci des URLs.
    try {
      writeGalleryToStorage(cleaned)
    } catch {
      // ignore
    }
    return cleaned
  } catch {
    return []
  }
}

function writeGalleryToStorage(items: GalleryImage[]) {
  try {
    localStorage.setItem(GALLERY_STORAGE_KEY, JSON.stringify(items))
  } catch {
    // quota / private mode — ignore
  }
}

/**
 * URL courte à persister dans pages_json.
 * Ne convertit plus les proxies en data URL (évite d’exploser la colonne DB).
 */
async function persistableImageUrl(url: string): Promise<string | null> {
  const trimmed = sanitizeStoredImageUrl(url)
  if (!trimmed) return null
  if (trimmed.startsWith('blob:')) return null
  if (isMediaFileUrl(trimmed) || trimmed.startsWith('/v1/media/files/') || trimmed.startsWith('/api/v1/media/files/')) {
    return absoluteMediaUrl(trimmed)
  }
  if (trimmed.startsWith('data:image/')) {
    if (isOversizedDataUrl(trimmed)) return null
    return trimmed
  }
  if (isMediaProxyUrl(trimmed)) {
    try {
      const parsed = new URL(trimmed, window.location.origin)
      const remote = parsed.searchParams.get('url')
      if (remote && isHttpUrl(remote)) return sanitizeStoredImageUrl(remote)
    } catch {
      // fall through
    }
    return null
  }
  if (isHttpUrl(trimmed)) {
    const loaded = await loadDisplayableImage(trimmed)
    if (!loaded.ok) return null
    if (isMediaProxyUrl(loaded.displayUrl)) {
      return trimmed
    }
    return sanitizeStoredImageUrl(loaded.displayUrl)
  }
  return null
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
  const [linkUrl, setLinkUrl] = useState('')
  const [debouncedLinkUrl, setDebouncedLinkUrl] = useState('')
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [linkPreviewStatus, setLinkPreviewStatus] = useState<LinkPreviewStatus>('idle')
  const [linkHint, setLinkHint] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [upload, setUpload] = useState<UploadState | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [galleryImages, setGalleryImages] = useState<GalleryImage[]>(() => readGalleryFromStorage())
  const [galleryQuery, setGalleryQuery] = useState('')

  const filteredGallery = useMemo(() => {
    const q = galleryQuery.trim().toLowerCase()
    if (!q) return galleryImages
    return galleryImages.filter(
      (item) => item.name.toLowerCase().includes(q) || item.url.toLowerCase().includes(q),
    )
  }, [galleryImages, galleryQuery])

  const pushToGallery = useCallback((url: string, name?: string) => {
    const cleaned = sanitizeStoredImageUrl(url)
    if (!cleaned || cleaned.startsWith('blob:') || cleaned.startsWith('data:')) return
    setGalleryImages((current) => {
      if (current.some((item) => item.url === cleaned)) return current
      const next: GalleryImage[] = [
        {
          id: `gal-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          url: cleaned,
          name: name?.trim() || 'Image importée',
          importedByYou: true,
          createdAt: Date.now(),
        },
        ...current,
      ].slice(0, 80)
      writeGalleryToStorage(next)
      return next
    })
  }, [])

  const removeFromGallery = useCallback((id: string) => {
    setGalleryImages((current) => {
      const next = current.filter((item) => item.id !== id)
      writeGalleryToStorage(next)
      return next
    })
  }, [])

  const clearUploadTimers = useCallback(() => {
    for (const id of uploadTimersRef.current) window.clearTimeout(id)
    uploadTimersRef.current = []
  }, [])

  const resetUpload = useCallback(() => {
    clearUploadTimers()
    uploadAbortRef.current = true
    setUploadError(null)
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
      setLinkUrl('')
      setDebouncedLinkUrl('')
      setPreviewUrl(null)
      setLinkPreviewStatus('idle')
      setLinkHint(null)
      setDragOver(false)
      setGalleryQuery('')
      resetUpload()
    }
  }, [open, resetUpload])

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedLinkUrl(linkUrl.trim()), 450)
    return () => window.clearTimeout(timer)
  }, [linkUrl])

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

  function selectImage(url: string, options?: { addToGallery?: boolean; galleryName?: string }) {
    void (async () => {
      if (isOversizedDataUrl(url)) {
        setLinkPreviewStatus('fail')
        setPreviewUrl(null)
        setLinkHint(
          'Image trop volumineuse pour un enregistrement inline. Importez-la via l’onglet Importations (upload serveur).',
        )
        return
      }
      const persisted = await persistableImageUrl(url)
      if (!persisted) {
        setLinkPreviewStatus('fail')
        setPreviewUrl(null)
        setLinkHint('Impossible de charger cette image. Essayez une image de démonstration.')
        return
      }
      if (options?.addToGallery) {
        pushToGallery(persisted, options.galleryName ?? url)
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
    if (!file.type.startsWith('image/')) {
      setUploadError('Choisissez un fichier image (JPEG, PNG, GIF, WebP…).')
      return
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError('Image trop volumineuse (max 5 Mo). Compressez-la avant de l’importer.')
      return
    }

    clearUploadTimers()
    uploadAbortRef.current = false
    setUploadError(null)
    setUpload((current) => {
      if (current?.previewUrl) URL.revokeObjectURL(current.previewUrl)
      return null
    })

    const objectUrl = URL.createObjectURL(file)
    setUpload({ file, previewUrl: objectUrl, progress: 8, status: 'uploading' })
    setTab('uploads')

    const schedule = (ms: number, fn: () => void) => {
      const id = window.setTimeout(fn, ms)
      uploadTimersRef.current.push(id)
    }

    schedule(200, () => {
      if (uploadAbortRef.current) return
      setUpload((current) => (current ? { ...current, progress: 35 } : null))
    })
    schedule(500, () => {
      if (uploadAbortRef.current) return
      setUpload((current) => (current ? { ...current, progress: 60 } : null))
    })

    void uploadMediaFile(file)
      .then((url) => {
        if (uploadAbortRef.current) return
        // Uniquement une URL serveur courte — jamais de data URL.
        if (!url || url.startsWith('data:') || url.startsWith('blob:')) {
          clearUploadTimers()
          setUploadError('Échec du téléversement de l\'image. Veuillez réessayer.')
          setUpload((current) => {
            if (current?.previewUrl) URL.revokeObjectURL(current.previewUrl)
            return null
          })
          if (fileInputRef.current) fileInputRef.current.value = ''
          return
        }
        setUpload((current) =>
          current ? { ...current, progress: 100, status: 'done' } : null,
        )
        selectImage(url, { addToGallery: true, galleryName: file.name })
      })
      .catch(() => {
        if (uploadAbortRef.current) return
        clearUploadTimers()
        // Bloque la sélection : pas d’appel à onSelect / pas de data URL.
        setUploadError('Échec du téléversement de l\'image. Veuillez réessayer.')
        setUpload((current) => {
          if (current?.previewUrl) URL.revokeObjectURL(current.previewUrl)
          return null
        })
        if (fileInputRef.current) fileInputRef.current.value = ''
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
            <UnsplashPicker active={open && tab === 'unsplash'} onSelect={selectImage} />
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
                    selectImage(previewUrl, {
                      addToGallery: true,
                      galleryName: linkUrl.trim() || 'Image depuis URL',
                    })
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
                        onClick={() =>
                          selectImage(linkUrl.trim(), {
                            addToGallery: true,
                            galleryName: linkUrl.trim(),
                          })
                        }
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
                    if (source) {
                      selectImage(source, {
                        addToGallery: true,
                        galleryName: linkUrl.trim() || 'Image depuis URL',
                      })
                    }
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
            <div className="flex min-h-[400px] flex-col gap-4 px-4 py-4">
              {uploadError ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-800">
                  {uploadError}
                </div>
              ) : null}
              {upload ? (
                <button
                  type="button"
                  onClick={cancelUpload}
                  className="relative h-28 w-full overflow-hidden rounded-xl border border-dashed border-slate-300 text-left shadow-sm"
                >
                  <img
                    src={upload.previewUrl}
                    alt={upload.file.name}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/75 via-black/35 to-transparent" />
                  <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3">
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
                  className={`flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 transition ${
                    galleryImages.length === 0 ? 'min-h-[280px] flex-1 py-12' : 'py-5'
                  } ${
                    dragOver
                      ? 'border-[#2563eb] bg-blue-50'
                      : 'border-slate-300 bg-slate-50 hover:border-slate-400 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-slate-500 shadow-sm">
                    <FolderUp size={20} />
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

              {galleryImages.length > 0 ? (
                <>
                  <div className="flex items-center gap-3">
                    <div className="h-px flex-1 bg-slate-200" />
                    <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
                      ou
                    </span>
                    <div className="h-px flex-1 bg-slate-200" />
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                      <h3 className="text-sm font-semibold text-gray-700">Ma galerie</h3>
                      <div className="relative w-full max-w-[220px]">
                        <Search
                          size={14}
                          className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                          aria-hidden
                        />
                        <input
                          value={galleryQuery}
                          onChange={(event) => setGalleryQuery(event.target.value)}
                          placeholder="Rechercher..."
                          className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-slate-400"
                        />
                      </div>
                    </div>

                    {filteredGallery.length === 0 ? (
                      <p className="py-8 text-center text-sm text-slate-400">
                        Aucun résultat pour cette recherche.
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {filteredGallery.map((item) => (
                          <div key={item.id} className="group relative">
                            <button
                              type="button"
                              onClick={() => selectImage(item.url)}
                              className="relative block aspect-square w-full overflow-hidden rounded-lg border border-slate-200 bg-white"
                              title={item.name}
                            >
                              <img
                                src={absoluteMediaUrl(item.url)}
                                alt={item.name}
                                className="h-full w-full object-cover transition group-hover:scale-[1.02]"
                                referrerPolicy="no-referrer"
                              />
                            </button>
                            <button
                              type="button"
                              title="Supprimer de la galerie"
                              aria-label="Supprimer de la galerie"
                              onClick={(event) => {
                                event.preventDefault()
                                event.stopPropagation()
                                removeFromGallery(item.id)
                              }}
                              className="absolute right-1.5 top-1.5 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-sm font-bold text-white opacity-0 shadow-sm transition group-hover:opacity-100 hover:bg-rose-600"
                            >
                              ×
                            </button>
                            {item.importedByYou ? (
                              <p className="mt-1 truncate text-center text-[10px] font-medium text-slate-400 opacity-0 transition group-hover:opacity-100">
                                Importé par vous
                              </p>
                            ) : (
                              <p className="mt-1 h-3" aria-hidden />
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  )
}
