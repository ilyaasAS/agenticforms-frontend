import { PageNameModal } from '../pages/PageNameModal'
import { DEFAULT_COVER_PAGE_TITLE } from './coverTypes'

type CoverNameModalProps = {
  initialTitle?: string
  onCancel: () => void
  onContinue: (title: string) => void
}

export function CoverNameModal({
  initialTitle = DEFAULT_COVER_PAGE_TITLE,
  onCancel,
  onContinue,
}: CoverNameModalProps) {
  return (
    <PageNameModal
      type="cover"
      initialTitle={initialTitle}
      onCancel={onCancel}
      onContinue={onContinue}
    />
  )
}
