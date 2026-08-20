import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { FolderUp, Loader2, Search, User, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { sanitizeStoredImageUrl, uploadMediaFile } from '../../../api/mediaApi'
import { SafeCoverImage } from '../cover/SafeCoverImage'
import { SettingsReferenceField } from '../logic/SettingsReferenceField'

type NativeAvatarModalProps = {
  open: boolean
  organizerLabel: string
  mode: 'host' | 'custom'
  customName: string
  imageUrl: string
  onClose: () => void
  onSave: (next: { mode: 'host' | 'custom'; customName: string; imageUrl: string }) => void
}

type GalleryImage = {
  id: string
  url: string
  name: string
}

const GALLERY_STORAGE_KEY = 'agenticforms.imageGallery.v1'
const MAX_UPLOAD_BYTES = 5_000_000

function readGallery(): GalleryImage[] {
  try {
    const raw = localStorage.getItem(GALLERY_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as GalleryImage[]
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item) => item?.url)
  } catch {
    return []
  }
}

function writeGallery(items: GalleryImage[]) {
  try {
    localStorage.setItem(GALLERY_STORAGE_KEY, JSON.stringify(items))
  } catch {
    // quota / private mode
  }
}

function HostGlyph({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-lg bg-[#1a73e8] text-white ${className}`}
    >
      <User size={18} strokeWidth={2} aria-hidden />
    </span>
  )
}

export function NativeAvatarModal({
  open,
  mode,
  customName,
  imageUrl,
  onClose,
  onSave,
}: NativeAvatarModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [draftMode, setDraftMode] = useState(mode)
  const [draftName, setDraftName] = useState(customName)
  const [draftImage, setDraftImage] = useState(imageUrl)
  const [showPicker, setShowPicker] = useState(!imageUrl)
  const [gallery, setGallery] = useState<GalleryImage[]>([])
  const [galleryQuery, setGalleryQuery] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)

  useEffect(() => {
    if (!open) return
    setDraftMode(mode)
    setDraftName(customName)
    setDraftImage(imageUrl)
    setShowPicker(!imageUrl)
    setGallery(readGallery())
    setUploadError(null)
  }, [open, mode, customName, imageUrl])

  useEffect(() => {
    if (!open) return
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const filteredGallery = useMemo(() => {
    const q = galleryQuery.trim().toLowerCase()
    if (!q) return gallery
    return gallery.filter(
      (item) => item.name.toLowerCase().includes(q) || item.url.toLowerCase().includes(q),
    )
  }, [gallery, galleryQuery])

  function pushGallery(url: string, name: string) {
    const cleaned = sanitizeStoredImageUrl(url)
    if (!cleaned) return
    setGallery((current) => {
      if (current.some((item) => item.url === cleaned)) return current
      const next = [
        { id: `gal-${Date.now()}`, url: cleaned, name },
        ...current,
      ].slice(0, 80)
      writeGallery(next)
      return next
    })
  }

  async function handleFiles(files: FileList | File[]) {
    const file = Array.from(files)[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setUploadError('Choisissez une image.')
      return
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError('Image trop lourde (5 Mo max).')
      return
    }
    setUploading(true)
    setUploadError(null)
    try {
      const url = await uploadMediaFile(file)
      setDraftImage(url)
      setShowPicker(false)
      pushGallery(url, file.name)
    } catch {
      setUploadError('Impossible d’importer l’image.')
    } finally {
      setUploading(false)
    }
  }

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4">
      <div
        role="dialog"
        aria-labelledby="native-avatar-title"
        className="relative w-full max-w-[520px] rounded-2xl bg-white p-5 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="absolute -top-3 -right-3 flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm hover:bg-slate-50"
        >
          <X size={14} />
        </button>

        <h2 id="native-avatar-title" className="text-lg font-semibold text-slate-900">
          Avatar
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Choisissez les avatars qui s’affichent lors de la planification de cet événement.
        </p>

        <div className="mt-4 inline-flex rounded-lg border border-slate-200 p-0.5 text-sm font-medium">
          <button
            type="button"
            onClick={() => setDraftMode('host')}
            className={`rounded-md px-3 py-1.5 ${
              draftMode === 'host' ? 'bg-slate-800 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            Avatar de l’hôte
          </button>
          <button
            type="button"
            onClick={() => setDraftMode('custom')}
            className={`rounded-md px-3 py-1.5 ${
              draftMode === 'custom' ? 'bg-slate-800 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            Personnalisé
          </button>
        </div>

        {draftMode === 'host' ? (
          <div className="mt-4 flex items-center gap-3 rounded-xl border border-blue-100 bg-[#eef5ff] px-3 py-3">
            <HostGlyph />
            <p className="min-w-0 flex-1 text-sm text-slate-800">
              La photo de profil AgenticForms sera affichée
            </p>
            <Link
              to="/dashboard/account"
              className="shrink-0 text-sm font-medium text-[#1a73e8] hover:underline"
            >
              Modifier le profil →
            </Link>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <SettingsReferenceField
              label="Nom"
              value={draftName}
              onChange={setDraftName}
              placeholder="ex. hôte ou nom de l’organisation"
              live
            />

            <div>
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Image</span>
              {draftImage && !showPicker ? (
                <div className="flex items-center gap-3">
                  <SafeCoverImage
                    src={draftImage}
                    alt=""
                    className="h-12 w-12 rounded-lg object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPicker(true)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Modifier
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <label
                    onDragOver={(event) => {
                      event.preventDefault()
                      setDragOver(true)
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={(event) => {
                      event.preventDefault()
                      setDragOver(false)
                      void handleFiles(event.dataTransfer.files)
                    }}
                    className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-8 text-center ${
                      dragOver ? 'border-[#1a73e8] bg-blue-50' : 'border-slate-200 bg-slate-50/50'
                    }`}
                  >
                    <FolderUp size={22} className="mb-2 text-slate-400" aria-hidden />
                    {uploading ? (
                      <span className="inline-flex items-center gap-2 text-sm text-slate-600">
                        <Loader2 size={14} className="animate-spin" />
                        Import…
                      </span>
                    ) : (
                      <span className="text-sm text-slate-600">
                        Glissez-déposez un fichier ou{' '}
                        <span className="font-medium text-[#1a73e8]">parcourir</span>
                      </span>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(event) => {
                        if (event.target.files) void handleFiles(event.target.files)
                        event.target.value = ''
                      }}
                    />
                  </label>
                  {uploadError ? <p className="text-xs text-red-600">{uploadError}</p> : null}

                  <div className="flex items-center gap-3 text-xs text-slate-400">
                    <span className="h-px flex-1 bg-slate-200" />
                    ou
                    <span className="h-px flex-1 bg-slate-200" />
                  </div>

                  <div>
                    <p className="mb-2 text-sm font-semibold text-slate-800">Ma galerie</p>
                    <div className="relative mb-3">
                      <Search
                        size={14}
                        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        value={galleryQuery}
                        onChange={(event) => setGalleryQuery(event.target.value)}
                        placeholder="Rechercher…"
                        className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-9 text-sm outline-none"
                      />
                    </div>
                    {filteredGallery.length === 0 ? (
                      <p className="text-xs text-slate-400">Aucune image pour l’instant.</p>
                    ) : (
                      <div className="grid max-h-40 grid-cols-5 gap-2 overflow-y-auto">
                        {filteredGallery.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setDraftImage(item.url)
                              setShowPicker(false)
                            }}
                            className="overflow-hidden rounded-lg border border-slate-200 hover:border-[#1a73e8]"
                          >
                            <SafeCoverImage
                              src={item.url}
                              alt={item.name}
                              className="h-14 w-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={() =>
              onSave({
                mode: draftMode,
                customName: draftName,
                imageUrl: draftMode === 'custom' ? draftImage : '',
              })
            }
            className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
          >
            Terminé
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export function NativeAvatarPreview({
  imageUrl,
  customMode,
}: {
  imageUrl?: string
  customMode?: boolean
}) {
  if (customMode && imageUrl) {
    return (
      <SafeCoverImage src={imageUrl} alt="" className="h-9 w-9 rounded-lg object-cover" />
    )
  }
  return <HostGlyph />
}
