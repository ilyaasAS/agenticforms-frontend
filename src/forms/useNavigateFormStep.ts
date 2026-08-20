import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  navigateFormStep,
  type NavigateFormStepOptions,
  type NavigateFormStepResult,
} from './navigateFormStep'

type HookOptions = Omit<NavigateFormStepOptions, 'navigate'>

/**
 * Hook React : `navigateFormStep` pré-câblé avec le router SPA.
 */
export function useNavigateFormStep() {
  const navigate = useNavigate()

  return useCallback(
    (destination: string, options: HookOptions = {}): NavigateFormStepResult =>
      navigateFormStep(destination, { ...options, navigate }),
    [navigate],
  )
}
