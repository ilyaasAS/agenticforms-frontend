import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'

type CreateModal = 'form' | 'scheduling' | null

type CreateFlowContextValue = {
  openFormModal: () => void
  openSchedulingModal: () => void
  closeModal: () => void
  activeModal: CreateModal
}

const CreateFlowContext = createContext<CreateFlowContextValue | null>(null)

export function CreateFlowProvider({ children }: { children: ReactNode }) {
  const [activeModal, setActiveModal] = useState<CreateModal>(null)

  const value = useMemo(
    () => ({
      activeModal,
      openFormModal: () => setActiveModal('form'),
      openSchedulingModal: () => setActiveModal('scheduling'),
      closeModal: () => setActiveModal(null),
    }),
    [activeModal],
  )

  return <CreateFlowContext.Provider value={value}>{children}</CreateFlowContext.Provider>
}

export function useCreateFlow() {
  const context = useContext(CreateFlowContext)
  if (!context) {
    throw new Error('useCreateFlow must be used within CreateFlowProvider')
  }
  return context
}
