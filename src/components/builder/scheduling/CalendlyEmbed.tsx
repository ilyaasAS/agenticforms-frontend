import { useEffect, useRef } from 'react'
import { calendlyEmbedSrc } from './calendlyUrl'

type CalendlyEmbedProps = {
  url: string
  interactive?: boolean
  minHeight?: number
  prefills?: { name?: string; email?: string }
  onScheduled?: () => void
}

export function CalendlyEmbed({
  url,
  interactive = true,
  minHeight = 640,
  prefills,
  onScheduled,
}: CalendlyEmbedProps) {
  const src = calendlyEmbedSrc(url, prefills)
  const onScheduledRef = useRef(onScheduled)
  onScheduledRef.current = onScheduled

  useEffect(() => {
    if (!interactive || !onScheduled) return undefined
    function onMessage(event: MessageEvent) {
      if (event.origin !== 'https://calendly.com') return
      const name =
        typeof event.data === 'object' && event.data != null && 'event' in event.data
          ? String((event.data as { event?: string }).event ?? '')
          : ''
      if (name === 'calendly.event_scheduled') {
        onScheduledRef.current?.()
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [interactive, onScheduled])

  return (
    <iframe
      title="Calendly"
      src={src}
      className="w-full rounded-xl bg-white"
      style={{ minHeight, pointerEvents: interactive ? 'auto' : 'none' }}
      loading="lazy"
    />
  )
}
