import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { defaultPrompts, type CreationType } from './dashboardData'

type HeroPromptContextValue = {
  selectedType: CreationType
  prompt: string
  setPrompt: (value: string) => void
  selectHeroType: (type: CreationType) => void
  promptRef: React.RefObject<HTMLTextAreaElement | null>
}

const HeroPromptContext = createContext<HeroPromptContextValue | null>(null)

export function HeroPromptProvider({ children }: { children: ReactNode }) {
  const [selectedType, setSelectedType] = useState<CreationType>('Application')
  const [prompt, setPrompt] = useState(defaultPrompts.Application)
  const promptRef = useRef<HTMLTextAreaElement>(null)

  const selectHeroType = useCallback((type: CreationType) => {
    setSelectedType(type)
    setPrompt(defaultPrompts[type])

    window.requestAnimationFrame(() => {
      document.getElementById('dashboard-hero')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
      promptRef.current?.focus()
    })
  }, [])

  const value = useMemo(
    () => ({
      selectedType,
      prompt,
      setPrompt,
      selectHeroType,
      promptRef,
    }),
    [selectedType, prompt, selectHeroType],
  )

  return <HeroPromptContext.Provider value={value}>{children}</HeroPromptContext.Provider>
}

export function useHeroPrompt() {
  const context = useContext(HeroPromptContext)
  if (!context) {
    throw new Error('useHeroPrompt must be used within HeroPromptProvider')
  }
  return context
}
