import { useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import type { FormPage, FormQuestion } from '../../dashboard/forms/formData'
import { LogicReferencePicker } from './LogicReferencePicker'
import type { Calculation } from './types'

type TemplateReferenceButtonProps = {
  onInsert: (text: string) => void
  questions: FormQuestion[]
  pages?: FormPage[]
  calculations?: Calculation[]
  title?: string
}

export function TemplateReferenceButton({
  onInsert,
  questions,
  pages = [],
  calculations = [],
  title = 'Ajouter une référence',
}: TemplateReferenceButtonProps) {
  const [open, setOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement | null>(null)

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        title={title}
        onClick={(event) => {
          event.stopPropagation()
          setOpen((current) => !current)
        }}
        className="flex h-7 w-7 items-center justify-center rounded-md bg-[#2563eb] text-white hover:bg-blue-700"
      >
        <Plus size={16} strokeWidth={2.5} />
      </button>
      <LogicReferencePicker
        open={open}
        onClose={() => setOpen(false)}
        onSelect={(item) => onInsert(item.insertText)}
        questions={questions}
        pages={pages}
        calculations={calculations}
        anchorRef={buttonRef}
      />
    </>
  )
}
