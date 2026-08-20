import { useEffect, useRef, useState, type ClipboardEvent as ReactClipboardEvent } from 'react'
import { Folder, Loader2, X } from 'lucide-react'
import {
  absoluteMediaUrl,
  isMediaFileUrl,
  mediaProxyUrl,
  resolveImageFromPage,
  uploadMediaFile,
} from '../../../api/mediaApi'
import { ApiError } from '../../../auth/types'
import type { FieldSettings } from '../../../forms/types'
import {
  buildAcceptAttribute,
  fileMatchesAccepted,
  isImageFileItem,
  looksLikeDirectImageUrl,
  looksLikeWebPageUrl,
  parseFileUploadValue,
  resolveFileErrorMessage,
  resolveLimitFileSize,
  resolveMaxFileSizeMb,
  resolveMaxFiles,
  serializeFileUploadValue,
  uploadLimitsHint,
  type FileUploadItem,
} from './fileField'
import { SafeCoverImage } from '../cover/SafeCoverImage'

type UploadRow = FileUploadItem & {
  id: string
  status: 'uploading' | 'done' | 'error'
  progress: number
  previewUrl?: string
  error?: string
}

type FileUploadInputProps = {
  value: string
  onChange: (next: string) => void
  settings?: FieldSettings | null
  textColor: string
  mutedColor: string
  borderColor: string
  /** Fond de la zone (souvent transparent / teinté). */
  zoneBg?: string
  className?: string
  disabled?: boolean
  /** Écoute Cmd/Ctrl+V même hors focus (canvas builder). */
  captureGlobalPaste?: boolean
}

function newId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('Lecture impossible'))
    }
    reader.onerror = () => reject(reader.error ?? new Error('Lecture impossible'))
    reader.readAsDataURL(file)
  })
}

function displayUrlForImage(url: string): string {
  const abs = absoluteMediaUrl(url)
  if (
    abs.startsWith('data:') ||
    abs.startsWith('blob:') ||
    isMediaFileUrl(abs) ||
    abs.includes('/v1/media/proxy')
  ) {
    return abs
  }
  if (/^https?:\/\//i.test(abs)) return mediaProxyUrl(abs)
  return abs
}

/** Résout une URL de fichier / page vers une URL d’aperçu image affichable. */
async function resolveItemPreview(item: FileUploadItem): Promise<string | undefined> {
  const url = item.url?.trim()
  if (!url) return undefined

  if (isImageFileItem(item) || looksLikeDirectImageUrl(url)) {
    return displayUrlForImage(url)
  }

  if (looksLikeWebPageUrl(url)) {
    try {
      const resolved = await resolveImageFromPage(url)
      if (resolved.ok && resolved.imageUrl?.trim()) {
        return displayUrlForImage(resolved.imageUrl.trim())
      }
    } catch {
      /* ignore */
    }
  }
  return undefined
}

/** Extrait les fichiers image / fichiers du presse-papiers (coller Fillout). */
function filesFromClipboard(event: ClipboardEvent | ReactClipboardEvent): File[] {
  const data = event.clipboardData
  if (!data) return []

  const fromFiles = Array.from(data.files ?? [])
  if (fromFiles.length > 0) return fromFiles

  const fromItems: File[] = []
  const items = Array.from(data.items ?? [])
  for (const item of items) {
    if (item.kind !== 'file') continue
    const file = item.getAsFile()
    if (!file) continue
    // Collage d’image sans nom → image.png comme Fillout.
    if (!file.name || file.name === 'image' || file.name === 'blob') {
      const ext =
        file.type === 'image/jpeg'
          ? 'jpg'
          : file.type === 'image/png'
            ? 'png'
            : file.type === 'image/gif'
              ? 'gif'
              : file.type === 'image/webp'
                ? 'webp'
                : 'png'
      fromItems.push(new File([file], `image.${ext}`, { type: file.type || 'image/png' }))
    } else {
      fromItems.push(file)
    }
  }
  return fromItems
}

export function FileUploadInput({
  value,
  onChange,
  settings,
  textColor,
  mutedColor,
  borderColor,
  zoneBg = 'transparent',
  className = '',
  disabled = false,
  captureGlobalPaste = false,
}: FileUploadInputProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const zoneRef = useRef<HTMLDivElement | null>(null)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const abortRef = useRef(false)
  const handleFilesRef = useRef<(fileList: FileList | File[]) => Promise<void>>(async () => {})
  const [dragging, setDragging] = useState(false)
  const [pasteArmed, setPasteArmed] = useState(captureGlobalPaste)
  const [rows, setRows] = useState<UploadRow[]>(() =>
    parseFileUploadValue(value).map((item) => ({
      ...item,
      id: newId(),
      status: 'done' as const,
      progress: 100,
      previewUrl: isImageFileItem(item) ? displayUrlForImage(item.url) : undefined,
    })),
  )
  const [localError, setLocalError] = useState<string | null>(null)

  useEffect(() => {
    abortRef.current = false
    return () => {
      abortRef.current = true
    }
  }, [])

  useEffect(() => {
    const parsed = parseFileUploadValue(value)
    let cancelled = false

    setRows((current) => {
      const uploading = current.filter((row) => row.status === 'uploading')
      if (uploading.length > 0) return current
      const done = current.filter((r) => r.status === 'done')
      const same =
        parsed.length === done.length &&
        parsed.every((item, index) => {
          const row = done[index]
          return row && row.url === item.url && row.name === item.name
        })
      if (same) {
        // Même liste : garder les previewUrl déjà résolus, compléter les manquants plus bas.
        return current
      }
      return parsed.map((item) => ({
        ...item,
        id: newId(),
        status: 'done' as const,
        progress: 100,
        previewUrl: isImageFileItem(item) ? displayUrlForImage(item.url) : undefined,
      }))
    })

    void (async () => {
      const items = parseFileUploadValue(value)
      for (const item of items) {
        if (cancelled) return
        const preview = await resolveItemPreview(item)
        if (!preview || cancelled) continue
        setRows((prev) =>
          prev.map((row) => {
            if (row.status !== 'done' || row.url !== item.url) return row
            if (row.previewUrl) return row
            return { ...row, previewUrl: preview }
          }),
        )
      }
    })()

    return () => {
      cancelled = true
    }
  }, [value])

  function commitDone(nextRows: UploadRow[]) {
    const items = nextRows
      .filter((row) => row.status === 'done' && row.url)
      .map(({ name, url, contentType, sizeBytes }) => ({
        name,
        url,
        contentType,
        sizeBytes,
      }))
    onChange(serializeFileUploadValue(items))
  }

  function openPicker() {
    if (disabled) return
    inputRef.current?.click()
  }

  async function handleFiles(fileList: FileList | File[]) {
    if (disabled) return
    const files = Array.from(fileList)
    if (files.length === 0) return

    const maxFiles = resolveMaxFiles(settings)
    const currentDone = rows.filter((r) => r.status === 'done' || r.status === 'uploading').length
    const remaining = Math.max(0, maxFiles - currentDone)
    if (remaining <= 0) {
      setLocalError(`Maximum ${maxFiles} fichier${maxFiles > 1 ? 's' : ''}.`)
      return
    }

    const toProcess = files.slice(0, remaining)
    setLocalError(null)

    for (const file of toProcess) {
      if (!fileMatchesAccepted(file, settings)) {
        setLocalError(resolveFileErrorMessage(settings))
        continue
      }
      if (resolveLimitFileSize(settings)) {
        const maxBytes = resolveMaxFileSizeMb(settings) * 1024 * 1024
        if (file.size > maxBytes) {
          setLocalError(
            `Fichier trop volumineux (max ${resolveMaxFileSizeMb(settings)} Mo).`,
          )
          continue
        }
      }

      const id = newId()
      const objectUrl = URL.createObjectURL(file)
      const isImage = file.type.startsWith('image/')
      setRows((prev) => [
        ...prev,
        {
          id,
          name: file.name,
          url: '',
          contentType: file.type || undefined,
          sizeBytes: file.size,
          status: 'uploading',
          progress: 8,
          previewUrl: isImage ? objectUrl : undefined,
        },
      ])

      const timers: number[] = []
      const tick = (p: number) => {
        timers.push(
          window.setTimeout(() => {
            if (abortRef.current) return
            setRows((prev) =>
              prev.map((row) => (row.id === id ? { ...row, progress: p } : row)),
            )
          }, p * 12),
        )
      }
      tick(28)
      tick(52)
      tick(73)

      try {
        let url: string
        try {
          url = await uploadMediaFile(file)
        } catch (err) {
          // Formulaire public sans session : repli data URL pour les petits fichiers.
          const unauthorized =
            err instanceof ApiError && (err.status === 401 || err.status === 403)
          if (unauthorized && file.size <= 2_500_000) {
            url = await fileToDataUrl(file)
          } else {
            throw err
          }
        }
        if (abortRef.current) return
        for (const t of timers) window.clearTimeout(t)
        setRows((prev) => {
          const next = prev.map((row) =>
            row.id === id
              ? {
                  ...row,
                  url,
                  status: 'done' as const,
                  progress: 100,
                  previewUrl: isImage ? displayUrlForImage(url) : row.previewUrl,
                }
              : row,
          )
          commitDone(next)
          return next
        })
      } catch (err) {
        for (const t of timers) window.clearTimeout(t)
        const message =
          err instanceof Error ? err.message : resolveFileErrorMessage(settings)
        setRows((prev) =>
          prev.map((row) =>
            row.id === id
              ? { ...row, status: 'error', progress: 0, error: message }
              : row,
          ),
        )
        setLocalError(message)
        URL.revokeObjectURL(objectUrl)
      }
    }
  }

  handleFilesRef.current = handleFiles

  useEffect(() => {
    if (disabled) return

    function onPaste(event: ClipboardEvent) {
      const files = filesFromClipboard(event)
      if (files.length === 0) return

      const active = document.activeElement as HTMLElement | null
      const root = rootRef.current
      const zoneFocused = Boolean(
        zoneRef.current &&
          (zoneRef.current === active || zoneRef.current.contains(active)),
      )
      const insideRoot = Boolean(root && active && root.contains(active))
      const allow =
        captureGlobalPaste ||
        pasteArmed ||
        zoneFocused ||
        insideRoot

      if (!allow) return

      // Si focus sur un autre champ texte hors de ce téléchargeur, ne pas intercepter.
      if (
        active &&
        (active.tagName === 'INPUT' ||
          active.tagName === 'TEXTAREA' ||
          active.isContentEditable) &&
        root &&
        !root.contains(active)
      ) {
        return
      }

      event.preventDefault()
      event.stopPropagation()
      void handleFilesRef.current(files)
    }

    window.addEventListener('paste', onPaste, true)
    return () => window.removeEventListener('paste', onPaste, true)
  }, [disabled, captureGlobalPaste, pasteArmed])

  function removeRow(id: string) {
    setRows((prev) => {
      const target = prev.find((row) => row.id === id)
      if (target?.previewUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(target.previewUrl)
      }
      const next = prev.filter((row) => row.id !== id)
      commitDone(next)
      return next
    })
    setLocalError(null)
  }

  const limits = uploadLimitsHint(settings)
  const accept = buildAcceptAttribute(settings)

  return (
    <div
      ref={rootRef}
      className={className}
      onPointerDown={() => {
        if (!disabled) setPasteArmed(true)
      }}
    >
      <div
        ref={zoneRef}
        tabIndex={disabled ? -1 : 0}
        role="button"
        aria-label="Zone de téléversement — coller ou déposer un fichier"
        className={`relative flex min-h-[160px] flex-col items-center justify-center rounded-xl border border-dashed px-4 py-6 outline-none transition focus-visible:ring-2 focus-visible:ring-white/40 ${
          dragging ? 'opacity-90' : ''
        }`}
        style={{
          borderColor,
          backgroundColor: zoneBg,
          color: textColor,
        }}
        onClick={() => {
          if (!disabled) zoneRef.current?.focus()
        }}
        onPaste={(event) => {
          if (disabled) return
          const files = filesFromClipboard(event)
          if (files.length === 0) return
          event.preventDefault()
          event.stopPropagation()
          void handleFiles(files)
        }}
        onDragEnter={(event) => {
          event.preventDefault()
          event.stopPropagation()
          if (!disabled) setDragging(true)
        }}
        onDragOver={(event) => {
          event.preventDefault()
          event.stopPropagation()
        }}
        onDragLeave={(event) => {
          event.preventDefault()
          event.stopPropagation()
          setDragging(false)
        }}
        onDrop={(event) => {
          event.preventDefault()
          event.stopPropagation()
          setDragging(false)
          if (event.dataTransfer.files?.length) {
            void handleFiles(event.dataTransfer.files)
          }
        }}
      >
        <Folder size={28} strokeWidth={1.75} style={{ color: textColor }} aria-hidden />
        <p className="mt-3 text-center text-sm" style={{ color: textColor }}>
          Glissez-déposez un fichier ou{' '}
          <button
            type="button"
            disabled={disabled}
            onClick={(event) => {
              event.stopPropagation()
              openPicker()
            }}
            className="underline underline-offset-2 disabled:opacity-50"
            style={{ color: textColor }}
          >
            parcourir
          </button>
        </p>
        {limits ? (
          <p className="mt-2 text-center text-xs" style={{ color: mutedColor }}>
            {limits}
          </p>
        ) : null}

        <input
          ref={inputRef}
          type="file"
          className="hidden"
          accept={accept}
          multiple={resolveMaxFiles(settings) > 1}
          disabled={disabled}
          onChange={(event) => {
            if (event.target.files?.length) void handleFiles(event.target.files)
            event.target.value = ''
          }}
        />

        {rows.length > 0 ? (
          <div className="mt-4 flex w-full flex-col gap-3">
            {rows.map((row) => (
              <div
                key={row.id}
                className="relative overflow-hidden rounded-lg"
                style={{
                  backgroundColor: 'rgba(0,0,0,0.35)',
                  minHeight: row.previewUrl ? 180 : 64,
                }}
              >
                {row.previewUrl ? (
                  <SafeCoverImage
                    src={row.previewUrl}
                    alt={row.name}
                    className="mx-auto max-h-56 w-full object-contain"
                  />
                ) : (
                  <div className="flex h-16 items-center px-3 text-sm text-white/90">
                    {row.name}
                  </div>
                )}

                <div
                  className={`absolute inset-x-0 top-0 flex items-start justify-between gap-2 px-3 py-2 text-white ${
                    row.status === 'done'
                      ? 'bg-emerald-600/75'
                      : row.status === 'error'
                        ? 'bg-red-700/80'
                        : 'bg-black/45'
                  }`}
                >
                  <p className="min-w-0 truncate text-xs font-medium">{row.name}</p>
                  <div className="flex shrink-0 items-start gap-2">
                    <div className="text-right">
                      {row.status === 'uploading' ? (
                        <>
                          <p className="text-xs font-semibold">
                            Chargement {Math.round(row.progress)}%
                          </p>
                          <button
                            type="button"
                            className="text-[10px] opacity-90 hover:underline"
                            onClick={() => removeRow(row.id)}
                          >
                            appuyer pour annuler
                          </button>
                        </>
                      ) : row.status === 'done' ? (
                        <>
                          <p className="text-xs font-semibold">Téléchargement terminé</p>
                          <button
                            type="button"
                            className="text-[10px] opacity-90 hover:underline"
                            onClick={() => removeRow(row.id)}
                          >
                            appuyer pour annuler
                          </button>
                        </>
                      ) : (
                        <p className="text-xs font-semibold">{row.error ?? 'Erreur'}</p>
                      )}
                    </div>
                    {row.status === 'uploading' ? (
                      <Loader2 size={16} className="mt-0.5 animate-spin" aria-hidden />
                    ) : (
                      <button
                        type="button"
                        onClick={() => removeRow(row.id)}
                        className="mt-0.5 rounded-full bg-black/30 p-0.5 hover:bg-black/50"
                        aria-label="Retirer le fichier"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </div>
      {localError ? (
        <p className="mt-2 text-xs text-red-300" role="alert">
          {localError}
        </p>
      ) : null}
    </div>
  )
}
