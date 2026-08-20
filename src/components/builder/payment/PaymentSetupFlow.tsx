import { useState } from 'react'
import { PaymentProductModal } from './PaymentProductModal'
import { PaymentTypePickerModal } from './PaymentTypePickerModal'
import type { PaymentConfig, PaymentType } from './paymentTypes'

type PaymentSetupFlowProps = {
  onClose: () => void
  onComplete: (config: PaymentConfig) => void
  onLegacy?: () => void
}

export function PaymentSetupFlow({ onClose, onComplete, onLegacy }: PaymentSetupFlowProps) {
  const [step, setStep] = useState<'type' | 'product'>('type')
  const [paymentType, setPaymentType] = useState<PaymentType | null>(null)

  if (step === 'product' && paymentType) {
    return (
      <PaymentProductModal
        paymentType={paymentType}
        onBack={() => setStep('type')}
        onClose={onClose}
        onSubmit={(config) => {
          onComplete(config)
          onClose()
        }}
      />
    )
  }

  return (
    <PaymentTypePickerModal
      onClose={onClose}
      onSelect={(type) => {
        setPaymentType(type)
        setStep('product')
      }}
      onLegacy={onLegacy}
    />
  )
}
