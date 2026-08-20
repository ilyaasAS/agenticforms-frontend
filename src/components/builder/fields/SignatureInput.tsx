import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { Folder, PenLine, Type, Upload, X } from 'lucide-react'
import type { FieldSettings } from '../../../forms/types'
import {
  DEFAULT_SIGNATURE_BUTTON,
  DEFAULT_SIGNATURE_TYPE_PLACEHOLDER,
  SIGNATURE_FONT_OPTIONS,
  parseSignatureValue,
  renderTypedSignatureDataUrl,
  resolveShowSignatureType,
  resolveShowSignatureUpload,
  resolveSignatureHeader,
  serializeSignatureValue,
  type SignatureMode,
  type SignatureValue,
} from './signatureField'

type SignatureInputProps = {
  value: string
  onChange: (next: string) => void
  settings?: FieldSettings | null
  textColor: string
  mutedColor: string
  borderColor: string
  buttonBg?: string
  className?: string
  disabled?: boolean
  /** Canvas éditeur : ouvrir le modal pour tester. */
  allowEdit?: boolean
}

export function SignatureInput({
  value,
  onChange,
  settings,
  textColor,
  borderColor,
  buttonBg = 'rgba(0,0,0,0.2)',
  className = '',
  disabled = false,
  allowEdit = true,
}: SignatureInputProps) {
  const [open, setOpen] = useState(false)
  const parsed = parseSignatureValue(value)

  function clear() {
    onChange('')
  }

  return (
    <div className={className}>
      {parsed?.dataUrl ? (
        <div
          className="relative overflow-hidden rounded-xl border"
          style={{ borderColor, backgroundColor: '#fff' }}
        >
          <img
            src={parsed.dataUrl}
            alt="Signature"
            className="mx-auto max-h-40 w-full object-contain p-2"
          />
          {!disabled && allowEdit ? (
            <div className="absolute top-2 right-2 flex gap-1">
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="rounded-full bg-black/50 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-black/70"
              >
                Modifier
              </button>
              <button
                type="button"
                onClick={clear}
                className="rounded-full bg-black/50 p-1 text-white hover:bg-black/70"
                aria-label="Effacer la signature"
              >
                <X size={14} />
              </button>
            </div>
          ) : null}
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled || !allowEdit}
          onClick={() => {
            if (!disabled && allowEdit) setOpen(true)
          }}
          className="inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-medium transition disabled:cursor-default disabled:opacity-70"
          style={{
            borderColor,
            backgroundColor: buttonBg,
            color: textColor,
          }}
        >
          <PenLine size={16} strokeWidth={2} aria-hidden />
          {DEFAULT_SIGNATURE_BUTTON}
        </button>
      )}

      {open ? (
        <SignaturePadModal
          settings={settings}
          initial={parsed}
          onClose={() => setOpen(false)}
          onDone={(next) => {
            onChange(serializeSignatureValue(next))
            setOpen(false)
          }}
        />
      ) : null}
    </div>
  )
}

function SignaturePadModal({
  settings,
  initial,
  onClose,
  onDone,
}: {
  settings?: FieldSettings | null
  initial: SignatureValue | null
  onClose: () => void
  onDone: (value: SignatureValue) => void
}) {
  const showType = resolveShowSignatureType(settings)
  const showUpload = resolveShowSignatureUpload(settings)
  const header = resolveSignatureHeader(settings)

  const modes: SignatureMode[] = [
    'draw',
    ...(showType ? (['type'] as const) : []),
    ...(showUpload ? (['upload'] as const) : []),
  ]
  const [mode, setMode] = useState<SignatureMode>(
    initial?.mode && modes.includes(initial.mode) ? initial.mode : 'draw',
  )
  const [typed, setTyped] = useState(initial?.text ?? '')
  const [fontId, setFontId] = useState(
    SIGNATURE_FONT_OPTIONS.find((f) => f.family === initial?.fontFamily)?.id ??
      SIGNATURE_FONT_OPTIONS[0]!.id,
  )
  const [fontOpen, setFontOpen] = useState(false)
  const [uploadPreview, setUploadPreview] = useState<string | null>(
    initial?.mode === 'upload' ? initial.dataUrl : null,
  )
  const [drawEmpty, setDrawEmpty] = useState(!initial?.dataUrl || initial.mode !== 'draw')

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const drawingRef = useRef(false)
  const hasStrokeRef = useRef(false)
  const fileRef = useRef<HTMLInputElement | null>(null)

  const font =
    SIGNATURE_FONT_OPTIONS.find((f) => f.id === fontId) ?? SIGNATURE_FONT_OPTIONS[0]!

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || mode !== 'draw') return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const ratio = window.devicePixelRatio || 1
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    canvas.width = Math.max(1, Math.floor(w * ratio))
    canvas.height = Math.max(1, Math.floor(h * ratio))
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#111827'
    ctx.lineWidth = 2.4
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    hasStrokeRef.current = false
    setDrawEmpty(true)

    if (initial?.mode === 'draw' && initial.dataUrl) {
      const img = new Image()
      img.onload = () => {
        ctx.drawImage(img, 0, 0, w, h)
        hasStrokeRef.current = true
        setDrawEmpty(false)
      }
      img.src = initial.dataUrl
    }
  }, [mode, initial])

  function pointerPos(event: ReactPointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  function onPointerDown(event: ReactPointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    canvas.setPointerCapture(event.pointerId)
    drawingRef.current = true
    const { x, y } = pointerPos(event)
    ctx.beginPath()
    ctx.moveTo(x, y)
  }

  function onPointerMove(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    const { x, y } = pointerPos(event)
    ctx.lineTo(x, y)
    ctx.stroke()
    hasStrokeRef.current = true
    setDrawEmpty(false)
  }

  function onPointerUp(event: ReactPointerEvent<HTMLCanvasElement>) {
    drawingRef.current = false
    try {
      canvasRef.current?.releasePointerCapture(event.pointerId)
    } catch {
      /* ignore */
    }
  }

  function handleFiles(files: FileList | File[]) {
    const file = Array.from(files)[0]
    if (!file || !file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onloadend = () => {
      if (typeof reader.result === 'string') setUploadPreview(reader.result)
    }
    reader.readAsDataURL(file)
  }

  function commit() {
    if (mode === 'draw') {
      const canvas = canvasRef.current
      if (!canvas || !hasStrokeRef.current) return
      onDone({ mode: 'draw', dataUrl: canvas.toDataURL('image/png') })
      return
    }
    if (mode === 'type') {
      const text = typed.trim()
      if (!text) return
      const dataUrl = renderTypedSignatureDataUrl(text, font.family)
      if (!dataUrl) return
      onDone({ mode: 'type', dataUrl, text, fontFamily: font.family })
      return
    }
    if (mode === 'upload' && uploadPreview) {
      onDone({ mode: 'upload', dataUrl: uploadPreview })
    }
  }

  const canDone =
    (mode === 'draw' && !drawEmpty) ||
    (mode === 'type' && typed.trim().length > 0) ||
    (mode === 'upload' && Boolean(uploadPreview))

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Signature"
      onClick={onClose}
    >
      <div
        className="flex w-full max-w-3xl overflow-hidden rounded-2xl border border-white/15 text-[#f5f0e8] shadow-2xl"
        style={{ backgroundColor: '#3b1c18' }}
        onClick={(event) => event.stopPropagation()}
      >
        <nav className="flex w-28 shrink-0 flex-col gap-1 border-r border-white/15 p-2">
          {(
            [
              { id: 'draw' as const, label: 'Dessiner', icon: PenLine },
              { id: 'type' as const, label: 'Taper', icon: Type },
              { id: 'upload' as const, label: 'Télécharger', icon: Upload },
            ] as const
          )
            .filter((item) => modes.includes(item.id))
            .map((item) => {
              const Icon = item.icon
              const active = mode === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMode(item.id)}
                  className={`flex flex-col items-center gap-1 rounded-xl px-2 py-3 text-xs font-medium transition ${
                    active
                      ? 'bg-white/20 text-white ring-1 ring-white/40'
                      : 'text-[#f5f0e8]/85 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon size={18} strokeWidth={2} aria-hidden />
                  {item.label}
                </button>
              )
            })}
        </nav>

        <div className="relative min-w-0 flex-1 p-4 sm:p-5">
          <div className="mb-3 flex items-start justify-between gap-3">
            <p className="text-sm font-semibold text-[#f5f0e8] sm:text-base">{header}</p>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1 text-[#f5f0e8] hover:bg-white/10"
              aria-label="Fermer"
            >
              <X size={18} />
            </button>
          </div>

          {mode === 'draw' ? (
            <canvas
              ref={canvasRef}
              className="h-52 w-full cursor-crosshair touch-none rounded-lg bg-white sm:h-64"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerLeave={onPointerUp}
            />
          ) : null}

          {mode === 'type' ? (
            <div>
              <input
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
                placeholder={DEFAULT_SIGNATURE_TYPE_PLACEHOLDER}
                className="h-52 w-full rounded-lg border-0 bg-white px-4 text-center text-3xl text-slate-900 outline-none placeholder:text-slate-500 sm:h-64"
                style={{ fontFamily: font.family }}
                aria-label="Texte de signature"
              />
              <div className="relative mt-3">
                <button
                  type="button"
                  onClick={() => setFontOpen((v) => !v)}
                  className="flex w-full items-center justify-between rounded-lg bg-white px-3 py-2 text-left text-slate-900"
                >
                  <span style={{ fontFamily: font.family }} className="text-lg">
                    {font.label}
                  </span>
                  <span className="text-slate-400">▾</span>
                </button>
                {fontOpen ? (
                  <div className="absolute z-10 mt-1 max-h-48 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
                    {SIGNATURE_FONT_OPTIONS.map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => {
                          setFontId(option.id)
                          setFontOpen(false)
                        }}
                        className={`block w-full px-3 py-2 text-left text-lg text-slate-900 hover:bg-slate-50 ${
                          option.id === fontId ? 'bg-blue-50' : ''
                        }`}
                        style={{ fontFamily: option.family }}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {mode === 'upload' ? (
            <div
              className="flex h-52 flex-col items-center justify-center rounded-lg border border-dashed border-white/50 bg-white/10 sm:h-64"
              onDragOver={(event) => {
                event.preventDefault()
                event.stopPropagation()
              }}
              onDrop={(event) => {
                event.preventDefault()
                event.stopPropagation()
                if (event.dataTransfer.files?.length) handleFiles(event.dataTransfer.files)
              }}
            >
              {uploadPreview ? (
                <img
                  src={uploadPreview}
                  alt="Aperçu signature"
                  className="max-h-44 max-w-full object-contain"
                />
              ) : (
                <>
                  <Folder size={28} className="text-[#f5f0e8]" aria-hidden />
                  <p className="mt-3 text-sm text-[#f5f0e8]">
                    Glissez-déposez un fichier ou{' '}
                    <button
                      type="button"
                      className="underline underline-offset-2"
                      onClick={() => fileRef.current?.click()}
                    >
                      parcourir
                    </button>
                  </p>
                  <p className="mt-1 text-xs text-[#f5f0e8]/70">PNG, JPEG, WebP…</p>
                </>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => {
                  if (event.target.files?.length) handleFiles(event.target.files)
                  event.target.value = ''
                }}
              />
            </div>
          ) : null}

          <div className="mt-4 flex justify-end">
            <button
              type="button"
              disabled={!canDone}
              onClick={commit}
              className="rounded-full bg-[#5c4038] px-5 py-2 text-sm font-semibold text-[#f5f0e8] ring-1 ring-white/25 hover:bg-[#6b4a40] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Fait
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
