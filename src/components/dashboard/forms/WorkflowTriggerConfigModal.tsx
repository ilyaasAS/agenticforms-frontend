import { useEffect, useRef, useState } from 'react'

export type DurationUnit = 'Minutes' | 'Heures' | 'Jours'

type SchedulingPageOption = {
  id: string
  title: string
}

type SchedulingTriggerModalProps = {
  showTimeBefore?: boolean
  pages: SchedulingPageOption[]
  initialPageId?: string | null
  initialAmount?: number
  initialUnit?: DurationUnit
  onClose: () => void
  onDone: (config: {
    pageId: string
    amount?: number
    unit?: DurationUnit
  }) => void
}

type AbandonTriggerModalProps = {
  initialAmount?: number
  initialUnit?: DurationUnit
  onClose: () => void
  onDone: (config: { amount: number; unit: DurationUnit }) => void
}

const units: DurationUnit[] = ['Minutes', 'Heures', 'Jours']

function HelpDot() {
  return (
    <span
      className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-slate-300 text-[10px] text-slate-400"
      title="Aide"
    >
      ?
    </span>
  )
}

function UnitSelect({
  value,
  onChange,
}: {
  value: DurationUnit
  onChange: (unit: DurationUnit) => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function onDocClick(event: MouseEvent) {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  return (
    <div ref={ref} className="relative z-30 min-w-[140px] flex-1">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800"
      >
        {value}
        <span className="text-slate-400">▾</span>
      </button>
      {open ? (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
          {units.map((unit) => (
            <button
              key={unit}
              type="button"
              onClick={() => {
                onChange(unit)
                setOpen(false)
              }}
              className={`block w-full px-3 py-2.5 text-left text-sm ${
                value === unit
                  ? 'bg-[#2563eb] text-white'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {unit}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function NumberInput({
  value,
  onChange,
}: {
  value: number
  onChange: (value: number) => void
}) {
  return (
    <input
      type="number"
      min={1}
      value={value}
      onChange={(event) => onChange(Math.max(1, Number(event.target.value) || 1))}
      className="w-28 rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
    />
  )
}

export function SchedulingTriggerModal({
  showTimeBefore = false,
  pages,
  initialPageId = null,
  initialAmount = 30,
  initialUnit = 'Minutes',
  onClose,
  onDone,
}: SchedulingTriggerModalProps) {
  const [pageId, setPageId] = useState(initialPageId ?? '')
  const [amount, setAmount] = useState(initialAmount)
  const [unit, setUnit] = useState<DurationUnit>(initialUnit)
  const [pageOpen, setPageOpen] = useState(false)
  const canDone = Boolean(pageId)

  const selectedPage = pages.find((page) => page.id === pageId)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4" onClick={onClose}>
      <div
        className="w-full max-w-md overflow-visible rounded-2xl bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between px-5 pt-5">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-slate-900">Page de planification</h2>
            <HelpDot />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Fermer"
          >
            ✕
          </button>
        </div>

        <div className="space-y-5 px-5 py-4 pb-28">
          <div className="relative">
            <button
              type="button"
              onClick={() => setPageOpen((open) => !open)}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5 text-left text-sm"
            >
              <span className={selectedPage ? 'text-slate-800' : 'text-slate-400'}>
                {selectedPage?.title ?? 'Sélectionnez une page de planification'}
              </span>
              <span className="text-slate-400">▾</span>
            </button>
            {pageOpen ? (
              <div className="absolute left-0 right-0 top-full z-10 mt-1 max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">
                {pages.length === 0 ? (
                  <p className="px-3 py-3 text-sm text-slate-500">
                    Aucune page de planification. Ajoutez-en une dans l’éditeur.
                  </p>
                ) : (
                  pages.map((page) => (
                    <button
                      key={page.id}
                      type="button"
                      onClick={() => {
                        setPageId(page.id)
                        setPageOpen(false)
                      }}
                      className="block w-full px-3 py-2.5 text-left text-sm text-slate-800 hover:bg-slate-50"
                    >
                      {page.title}
                    </button>
                  ))
                )}
              </div>
            ) : null}
          </div>

          {showTimeBefore ? (
            <div>
              <div className="mb-2 flex items-center gap-2">
                <p className="text-sm font-medium text-slate-800">Temps avant l’événement</p>
                <HelpDot />
              </div>
              <div className="flex gap-2">
                <NumberInput value={amount} onChange={setAmount} />
                <UnitSelect value={unit} onChange={setUnit} />
              </div>
            </div>
          ) : null}
        </div>

        <div className="flex justify-end border-t border-slate-100 bg-slate-50 px-5 py-3">
          <button
            type="button"
            disabled={!canDone}
            onClick={() =>
              onDone(
                showTimeBefore
                  ? { pageId, amount, unit }
                  : { pageId },
              )
            }
            className={`rounded-xl px-4 py-2.5 text-sm font-semibold text-white ${
              canDone ? 'bg-slate-700 hover:bg-slate-800' : 'cursor-not-allowed bg-slate-300'
            }`}
          >
            Fait
          </button>
        </div>
      </div>
    </div>
  )
}

export function AbandonTriggerModal({
  initialAmount = 30,
  initialUnit = 'Minutes',
  onClose,
  onDone,
}: AbandonTriggerModalProps) {
  const [amount, setAmount] = useState(initialAmount)
  const [unit, setUnit] = useState<DurationUnit>(initialUnit)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4" onClick={onClose}>
      <div
        className="w-full max-w-lg overflow-visible rounded-2xl bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-5 pt-5">
          <div className="flex items-start gap-2">
            <p className="text-sm font-medium leading-snug text-slate-800">
              Délai avant que l’abandon ne soit considéré comme terminé :
            </p>
            <HelpDot />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Fermer"
          >
            ✕
          </button>
        </div>

        <div className="flex gap-2 px-5 py-5 pb-28">
          <NumberInput value={amount} onChange={setAmount} />
          <UnitSelect value={unit} onChange={setUnit} />
        </div>

        <div className="flex justify-end px-5 pb-5">
          <button
            type="button"
            onClick={() => onDone({ amount, unit })}
            className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Fait
          </button>
        </div>
      </div>
    </div>
  )
}
