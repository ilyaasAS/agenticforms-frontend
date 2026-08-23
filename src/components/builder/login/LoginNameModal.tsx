import { PageNameModal } from '../pages/PageNameModal'

type LoginNameModalProps = {
  initialTitle?: string
  onCancel: () => void
  onContinue: (title: string) => void
}

export function LoginNameModal({
  initialTitle = 'Login',
  onCancel,
  onContinue,
}: LoginNameModalProps) {
  return (
    <PageNameModal
      type="login"
      initialTitle={initialTitle}
      onCancel={onCancel}
      onContinue={onContinue}
    />
  )
}
