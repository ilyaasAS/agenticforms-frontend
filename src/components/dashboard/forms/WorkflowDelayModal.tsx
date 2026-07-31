import { useEffect, useRef, useState } from 'react'
import type { DurationUnit } from './WorkflowTriggerConfigModal'

type WorkflowDelayModalProps = {
  onClose: () => void
  onDone: () => void
}

const units: DurationUnit[] = ['Minutes', 'Heures', 'Jours']

export function WorkflowDelayModal({ onClose, onDone }: WorkflowDelayModalProps) {
  const [amount, setAmount] = useState(30)
  const [unit, setUnit] = useState<DurationUnit>('Minutes')
  const [unitOpen, setUnitOpen] = useState(false)
  const unitRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function onDocClick(event: MouseEvent) {
      if (!unitRef.current?.contains(event.target as Node)) setUnitOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const canDone = amount >= 1

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            aria-label="Fermer"
          >
            ✕
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-800">
              Retard <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              min={1}
              value={amount}
              onChange={(event) => setAmount(Math.max(1, Number(event.target.value) || 1))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#2563eb]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-800">
              Unités <span className="text-rose-500">*</span>
            </label>
            <div ref={unitRef} className="relative">
              <button
                type="button"
                onClick={() => setUnitOpen((open) => !open)}
                className={`flex w-full items-center justify-between rounded-xl border bg-white px-3 py-2.5 text-left text-sm text-slate-800 ${
                  unitOpen ? 'border-[#2563eb]' : 'border-slate-200'
                }`}
              >
                {unit}
                <span className="text-slate-400">▾</span>
              </button>
              {unitOpen ? (
                <div className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                  {units.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => {
                        setUnit(item)
                        setUnitOpen(false)
                      }}
                      className={`block w-full px-3 py-2.5 text-left text-sm ${
                        unit === item
                          ? 'bg-[#2563eb] text-white'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            disabled={!canDone}
            onClick={onDone}
            className={`rounded-xl px-4 py-2 text-sm font-semibold text-white ${
              canDone ? 'bg-slate-900 hover:bg-slate-800' : 'cursor-not-allowed bg-slate-300'
            }`}
          >
            Fait
          </button>
        </div>
      </div>
    </div>
  )
}
