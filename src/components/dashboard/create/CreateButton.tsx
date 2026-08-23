import { useEffect, useRef, useState } from 'react'
import { SHOW_CREATE_APP_AND_DATABASE } from '../cdaUiFlags'
import { PlusIcon } from '../DashboardIcons'
import { useHeroPrompt } from '../HeroPromptContext'
import { useCreateFlow } from './CreateFlowContext'
import {
  AppOptionIcon,
  DatabaseOptionIcon,
  FormOptionIcon,
  SchedulingOptionIcon,
} from './CreateOptionIcons'

const createOptions = [
  {
    id: 'app',
    label: 'Application',
    icon: AppOptionIcon,
    iconBg: 'bg-amber-100 text-amber-700',
  },
  {
    id: 'database',
    label: 'Base de données',
    icon: DatabaseOptionIcon,
    iconBg: 'bg-emerald-100 text-emerald-700',
  },
  {
    id: 'form',
    label: 'Formulaire',
    icon: FormOptionIcon,
    iconBg: 'bg-blue-100 text-blue-700',
  },
  {
    id: 'scheduling',
    label: 'Planification',
    icon: SchedulingOptionIcon,
    iconBg: 'bg-rose-100 text-rose-700',
  },
] as const

const visibleCreateOptions = createOptions.filter((option) => {
  if (!SHOW_CREATE_APP_AND_DATABASE && (option.id === 'app' || option.id === 'database')) {
    return false
  }
  return true
})

type CreateButtonProps = {
  className?: string
  onMenuToggle?: (open: boolean) => void
}

export function CreateButton({ className = '', onMenuToggle }: CreateButtonProps) {
  const { openFormModal, openSchedulingModal } = useCreateFlow()
  const { selectHeroType } = useHeroPrompt()
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const closeMenu = () => {
    setIsOpen(false)
    onMenuToggle?.(false)
  }

  const toggleMenu = () => {
    setIsOpen((value) => {
      const next = !value
      onMenuToggle?.(next)
      return next
    })
  }

  useEffect(() => {
    if (!isOpen) return

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        closeMenu()
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen])

  const handleOptionClick = (optionId: (typeof createOptions)[number]['id']) => {
    closeMenu()

    if (optionId === 'app') {
      selectHeroType('Application')
      return
    }

    if (optionId === 'database') {
      selectHeroType('Base de donnée')
      return
    }

    if (optionId === 'form') {
      openFormModal()
      return
    }

    if (optionId === 'scheduling') {
      openSchedulingModal()
    }
  }

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={toggleMenu}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563eb] px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
      >
        <PlusIcon className="h-4 w-4" />
        Créer un formulaire
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute left-0 top-[calc(100%+0.5rem)] z-40 w-full min-w-[220px] overflow-hidden rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg"
        >
          {visibleCreateOptions.map(({ id, label, icon: Icon, iconBg }) => (
            <button
              key={id}
              type="button"
              role="menuitem"
              onClick={() => handleOptionClick(id)}
              className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition hover:bg-slate-50"
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${iconBg}`}
              >
                <Icon className="h-5 w-5" />
              </span>
              <span className="text-sm font-medium text-slate-900">{label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
