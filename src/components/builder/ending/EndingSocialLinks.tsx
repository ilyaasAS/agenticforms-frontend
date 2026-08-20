import { ensureHttpsRedirectUrl } from '../../../forms/navigateFormStep'
import type { EndingBlockAlignment } from './endingTypes'
import {
  SocialPlatformIcon,
  type EndingIconStyle,
  type EndingSocialLink,
} from './socialPlatforms'

type EndingSocialLinksProps = {
  links: EndingSocialLink[]
  alignment?: EndingBlockAlignment
  color?: string
  iconStyle?: EndingIconStyle
  /** En éditeur : liens non cliquables. */
  interactive?: boolean
  className?: string
}

function alignClass(alignment?: EndingBlockAlignment): string {
  if (alignment === 'left') return 'justify-start'
  if (alignment === 'right') return 'justify-end'
  return 'justify-center'
}

/**
 * Rangée d’icônes réseaux sociaux (canvas + page publique).
 * Styles Fillout : plein / contour / transparent.
 */
export function EndingSocialLinks({
  links,
  alignment = 'center',
  color = '#ffffff',
  iconStyle = 'solid',
  interactive = true,
  className = '',
}: EndingSocialLinksProps) {
  const tone = /^#[0-9a-fA-F]{6}$/.test(color) ? color : '#ffffff'

  if (links.length === 0) {
    return (
      <p className={`text-sm opacity-70 ${className}`}>Ajoutez un réseau social</p>
    )
  }

  return (
    <div className={`flex flex-wrap items-center gap-3 ${alignClass(alignment)} ${className}`}>
      {links.map((link) => {
        const href = link.url.trim() ? ensureHttpsRedirectUrl(link.url.trim()) || link.url.trim() : ''
        const icon = (
          <span
            className={`inline-flex h-10 w-10 items-center justify-center transition ${
              iconStyle === 'solid'
                ? 'rounded-full'
                : iconStyle === 'outline'
                  ? 'rounded-full border-2 bg-transparent'
                  : 'rounded-full bg-transparent'
            }`}
            style={
              iconStyle === 'solid'
                ? { backgroundColor: tone, color: contrastFor(tone) }
                : { borderColor: tone, color: tone }
            }
          >
            <SocialPlatformIcon platform={link.platform} size={18} />
          </span>
        )

        if (!interactive || !href) {
          return (
            <span key={link.id} className="inline-flex" title={link.platform}>
              {icon}
            </span>
          )
        }

        return (
          <a
            key={link.id}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex hover:opacity-90"
            aria-label={link.platform}
            onClick={(event) => event.stopPropagation()}
          >
            {icon}
          </a>
        )
      })}
    </div>
  )
}

function contrastFor(hex: string): string {
  const raw = hex.replace('#', '')
  if (raw.length !== 6) return '#0f172a'
  const r = Number.parseInt(raw.slice(0, 2), 16)
  const g = Number.parseInt(raw.slice(2, 4), 16)
  const b = Number.parseInt(raw.slice(4, 6), 16)
  const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luma > 0.62 ? '#0f172a' : '#ffffff'
}
