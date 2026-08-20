import { useEffect, useState } from 'react'
import { Loader2, Search } from 'lucide-react'
import { searchUnsplashImages, type PickerImage } from './unsplashService'

type UnsplashPickerProps = {
  active: boolean
  onSelect: (imageUrl: string) => void
}

/**
 * Onglet Unsplash du sélecteur d’images :
 * API réelle + bannière ambre non bloquante + grille (API ou mock).
 */
export function UnsplashPicker({ active, onSelect }: UnsplashPickerProps) {
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [images, setImages] = useState<PickerImage[]>([])
  const [loading, setLoading] = useState(false)
  const [unsplashError, setUnsplashError] = useState<string | null>(null)
  const [unsplashWarning, setUnsplashWarning] = useState<string | null>(null)
  const [unsplashRetry, setUnsplashRetry] = useState(0)

  useEffect(() => {
    if (!active) return
    const timer = window.setTimeout(() => setDebouncedQuery(query), 280)
    return () => window.clearTimeout(timer)
  }, [active, query])

  useEffect(() => {
    if (!active) {
      setQuery('')
      setDebouncedQuery('')
      setImages([])
      setUnsplashError(null)
      setUnsplashWarning(null)
      setLoading(false)
      return
    }

    let cancelled = false
    setLoading(true)
    setUnsplashError(null)
    setUnsplashWarning(null)

    void searchUnsplashImages(debouncedQuery)
      .then((result) => {
        if (cancelled) return
        setImages(result.images)
        setUnsplashError(result.error)
        setUnsplashWarning(result.warning)
      })
      .catch((err) => {
        console.error('[UnsplashPicker] échec inattendu', err)
        if (cancelled) return
        // Dernier filet : le service ne doit pas throw ; si ça arrive, UI vide + erreur.
        setImages([])
        setUnsplashError("Impossible de joindre l'API Unsplash.")
        setUnsplashWarning(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [active, debouncedQuery, unsplashRetry])

  return (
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
            Recherche Unsplash…
          </div>
        ) : unsplashError && images.length === 0 ? (
          <div className="mx-auto max-w-md rounded-xl border border-rose-200 bg-rose-50 px-4 py-6 text-center">
            <p className="text-sm font-medium text-rose-900">{unsplashError}</p>
            <button
              type="button"
              onClick={() => setUnsplashRetry((n) => n + 1)}
              className="mt-3 rounded-lg bg-rose-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-950"
            >
              Réessayer
            </button>
          </div>
        ) : (
          <>
            {unsplashWarning ? (
              <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
                <p>{unsplashWarning}</p>
                <button
                  type="button"
                  onClick={() => setUnsplashRetry((n) => n + 1)}
                  className="mt-1.5 font-semibold text-amber-950 underline-offset-2 hover:underline"
                >
                  Réessayer l&apos;API Unsplash
                </button>
              </div>
            ) : null}

            {images.length === 0 ? (
              <p className="py-16 text-center text-sm text-slate-500">
                {debouncedQuery.trim()
                  ? 'Aucune image trouvée pour cette recherche.'
                  : 'Aucune image populaire disponible.'}
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {images.map((image) => (
                  <button
                    key={image.id}
                    type="button"
                    onClick={() => onSelect(image.url)}
                    className="group relative aspect-[4/3] overflow-hidden rounded-lg bg-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563eb]"
                    title={
                      image.photographer ? `${image.alt} — ${image.photographer}` : image.alt
                    }
                  >
                    <img
                      src={image.thumb}
                      alt={image.alt}
                      className="h-full w-full object-cover transition group-hover:scale-[1.03]"
                      loading="lazy"
                      referrerPolicy="no-referrer"
                    />
                    <span className="pointer-events-none absolute inset-0 bg-black/0 transition group-hover:bg-black/20" />
                    {image.photographer ? (
                      <span className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/70 to-transparent px-1.5 pb-1 pt-4 text-[10px] font-medium text-white opacity-0 transition group-hover:opacity-100">
                        {image.photographer}
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <p className="shrink-0 border-t border-slate-100 px-4 py-2.5 text-center text-xs text-slate-400">
        {unsplashWarning
          ? "Images d'exemple (API Unsplash indisponible)"
          : 'Images par Unsplash'}
      </p>
    </div>
  )
}
