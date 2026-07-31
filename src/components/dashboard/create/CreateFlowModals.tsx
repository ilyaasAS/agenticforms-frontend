import { useCreateFlow } from './CreateFlowContext'
import { FormStartModal } from './FormStartModal'
import { SchedulingFlow } from './SchedulingFlow'

export function CreateFlowModals() {
  const { activeModal, closeModal } = useCreateFlow()

  if (activeModal === 'form') {
    return <FormStartModal onClose={closeModal} />
  }

  if (activeModal === 'scheduling') {
    return <SchedulingFlow onClose={closeModal} />
  }

  return null
}
