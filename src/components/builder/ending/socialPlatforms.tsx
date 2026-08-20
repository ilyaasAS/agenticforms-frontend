import type { LucideIcon } from 'lucide-react'
import {
  Apple,
  Globe,
  Podcast,
  Share2,
} from 'lucide-react'

export type SocialPlatformId =
  | 'facebook'
  | 'x'
  | 'instagram'
  | 'linkedin'
  | 'youtube'
  | 'pinterest'
  | 'tiktok'
  | 'spotify'
  | 'snapchat'
  | 'reddit'
  | 'discord'
  | 'github'
  | 'dribbble'
  | 'behance'
  | 'medium'
  | 'apple'
  | 'telegram'
  | 'amazon'
  | 'threads'
  | 'etsy'
  | 'website'
  | 'podcast'

export type EndingSocialLink = {
  id: string
  platform: SocialPlatformId
  url: string
}

export type EndingIconStyle = 'solid' | 'outline' | 'clear'

type PlatformMeta = {
  id: SocialPlatformId
  label: string
  /** Icône Lucide si pas de glyphe marque dédié. */
  Lucide?: LucideIcon
}

/** Glyphe SVG marque (currentColor) — lucide n’embarque plus les marques. */
function BrandGlyph({
  platform,
  size = 18,
}: {
  platform: SocialPlatformId
  size?: number
}) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'currentColor',
    'aria-hidden': true as const,
  }
  switch (platform) {
    case 'facebook':
      return (
        <svg {...common}>
          <path d="M14 8h2V5h-2c-2.2 0-4 1.8-4 4v2H8v3h2v7h3v-7h2.2l.8-3H13V9c0-.6.4-1 1-1z" />
        </svg>
      )
    case 'x':
      return (
        <svg {...common}>
          <path d="M3.5 3.5h4.2l4.1 5.8L17.3 3.5H21l-6.4 8.3L21.5 20.5h-4.2l-4.5-6.3-5.3 6.3H3.5l6.9-8.1L3.5 3.5z" />
        </svg>
      )
    case 'instagram':
      return (
        <svg {...common}>
          <path d="M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm5 4.5A4.5 4.5 0 1 0 16.5 12 4.5 4.5 0 0 0 12 7.5zm0 2A2.5 2.5 0 1 1 9.5 12 2.5 2.5 0 0 1 12 9.5zm5.25-3.35a1.1 1.1 0 1 0 1.1 1.1 1.1 1.1 0 0 0-1.1-1.1z" />
        </svg>
      )
    case 'linkedin':
      return (
        <svg {...common}>
          <path d="M6.5 9.5H3.7V20h2.8V9.5zM5.1 4A1.65 1.65 0 1 0 5.1 7.3 1.65 1.65 0 0 0 5.1 4zM20.3 13.2c0-3.1-1.7-4.5-3.9-4.5a3.4 3.4 0 0 0-3 1.6V9.5H10.6c0 .8 0 10.5 0 10.5h2.8v-5.9c0-.3 0-.7.1-1 .3-.7.9-1.5 2-1.5 1.4 0 2 1.1 2 2.7V20h2.8v-6.8z" />
        </svg>
      )
    case 'youtube':
      return (
        <svg {...common}>
          <path d="M23 7.5a3 3 0 0 0-2.1-2.1C19 5 12 5 12 5s-7 0-8.9.4A3 3 0 0 0 1 7.5 31.5 31.5 0 0 0 1 12a31.5 31.5 0 0 0 .1 4.5 3 3 0 0 0 2.1 2.1C5 19 12 19 12 19s7 0 8.9-.4a3 3 0 0 0 2.1-2.1A31.5 31.5 0 0 0 23 12a31.5 31.5 0 0 0 0-4.5zM10 15.2V8.8L16 12l-6 3.2z" />
        </svg>
      )
    case 'pinterest':
      return (
        <svg {...common}>
          <path d="M12 2a10 10 0 0 0-3.6 19.3c-.1-.8-.2-2.1 0-3l1.3-5.4s-.3-.7-.3-1.6c0-1.5.9-2.6 2-2.6.9 0 1.4.7 1.4 1.5 0 .9-.6 2.3-.9 3.5-.3 1.1.5 1.9 1.6 1.9 1.9 0 3.2-2.4 3.2-5.3 0-2.2-1.5-3.8-4.2-3.8a4.5 4.5 0 0 0-4.7 4.5c0 .9.3 1.8.7 2.3a.4.4 0 0 1 .1.4l-.2.9c0 .1-.2.2-.4.1-1.4-.6-2.1-2.2-2.1-4A6 6 0 0 1 12.8 5c3.2 0 5.5 2.2 5.5 4.8 0 3.3-1.8 5.7-4.2 5.7-.8 0-1.6-.4-1.9-.9l-.5 2c-.2.7-.7 1.5-1 2A10 10 0 1 0 12 2z" />
        </svg>
      )
    case 'tiktok':
      return (
        <svg {...common}>
          <path d="M19.6 7.2a6.5 6.5 0 0 1-3.8-1.2v7.3a5.7 5.7 0 1 1-5.7-5.7c.3 0 .6 0 .9.1v2.9a2.8 2.8 0 1 0 2 2.7V2.5h2.8a6.5 6.5 0 0 0 3.8 3.6v1.1z" />
        </svg>
      )
    case 'spotify':
      return (
        <svg {...common}>
          <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm4.6 14.4a.75.75 0 0 1-1 .25 8.3 8.3 0 0 0-8.5-.2.75.75 0 1 1-.7-1.3 9.8 9.8 0 0 1 10 .25.75.75 0 0 1 .2 1zm1.3-2.8a.9.9 0 0 1-1.2.3 10.5 10.5 0 0 0-10.8-.2.9.9 0 1 1-.8-1.6 12.3 12.3 0 0 1 12.6.25.9.9 0 0 1 .2 1.25zm.1-2.9a1 1 0 0 1-1.4.35 13.5 13.5 0 0 0-13.5-.25 1 1 0 1 1-.8-1.85 15.5 15.5 0 0 1 15.5.3 1 1 0 0 1 .2 1.45z" />
        </svg>
      )
    case 'snapchat':
      return (
        <svg {...common}>
          <path d="M12 3c2.6 0 4.7 1.9 4.7 5.1 0 1.3-.2 2.5.6 3.5.4.5 1 .8 1.5 1 .3.1.4.3.3.5-.2.6-1.1.9-1.6 1.1-.2.1-.3.2-.3.4 0 .6.5 1.1 1.1 1.5.3.2.4.5.2.8-.5.7-1.6.6-2.3.6-.3 0-.5.1-.6.3-.4.7-1.2 1.7-3.6 1.7s-3.2-1-3.6-1.7c-.1-.2-.3-.3-.6-.3-.7 0-1.8.1-2.3-.6-.2-.3-.1-.6.2-.8.6-.4 1.1-.9 1.1-1.5 0-.2-.1-.3-.3-.4-.5-.2-1.4-.5-1.6-1.1-.1-.2 0-.4.3-.5.5-.2 1.1-.5 1.5-1 .8-1 .6-2.2.6-3.5C7.3 4.9 9.4 3 12 3z" />
        </svg>
      )
    case 'reddit':
      return (
        <svg {...common}>
          <path d="M14.5 4.2 15.7 9a4.2 4.2 0 0 1 2.7-.9 1.6 1.6 0 1 1 1.1 2.8 2.8 2.8 0 0 1 0 .4c0 2.9-3.3 5.2-7.5 5.2S4.5 14.2 4.5 11.3a2.8 2.8 0 0 1 0-.4A1.6 1.6 0 1 1 7.6 8.1a4.2 4.2 0 0 1 2.7.9l1.2-4.8a.8.8 0 0 1 1-.6l2 .5a.8.8 0 0 1 .6 1zm-4.2 8.1a1 1 0 1 0-1 1 1 1 0 0 0 1-1zm5.4 0a1 1 0 1 0-1 1 1 1 0 0 0 1-1zm-5.3 2.5a3.7 3.7 0 0 0 5.2 0 .6.6 0 0 0-.8-.8 2.5 2.5 0 0 1-3.6 0 .6.6 0 1 0-.8.8z" />
        </svg>
      )
    case 'discord':
      return (
        <svg {...common}>
          <path d="M19.3 5.2A17 17 0 0 0 15 3.7l-.3.6a15.4 15.4 0 0 1 3.4 1.4 13.5 13.5 0 0 0-12.2 0A15 15 0 0 1 9.3 4.3L9 3.7a17 17 0 0 0-4.3 1.5C2.2 9.3 1.5 13.2 1.8 17a16.8 16.8 0 0 0 5.1 2.6l.7-1.1a10.8 10.8 0 0 1-1.7-.8l.4-.3a12 12 0 0 0 10.4 0l.4.3a10.8 10.8 0 0 1-1.7.8l.7 1.1A16.8 16.8 0 0 0 22.2 17c.4-4.3-.5-8.1-2.9-11.8zM8.8 14.5a1.6 1.6 0 1 1 1.6-1.6 1.6 1.6 0 0 1-1.6 1.6zm6.4 0a1.6 1.6 0 1 1 1.6-1.6 1.6 1.6 0 0 1-1.6 1.6z" />
        </svg>
      )
    case 'github':
      return (
        <svg {...common}>
          <path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.2-3.4-1.2-.5-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.7.4-1.1.6-1.4-2.2-.3-4.6-1.1-4.6-5a3.9 3.9 0 0 1 1-2.7 3.6 3.6 0 0 1 .1-2.7s.8-.3 2.8 1a9.6 9.6 0 0 1 5 0c2-1.3 2.8-1 2.8-1a3.6 3.6 0 0 1 .1 2.7 3.9 3.9 0 0 1 1 2.7c0 3.9-2.3 4.7-4.6 5 .4.3.7.9.7 1.9v2.8c0 .3.2.6.7.5A10 10 0 0 0 12 2z" />
        </svg>
      )
    case 'dribbble':
      return (
        <svg {...common}>
          <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm6.6 5.3a8 8 0 0 1 1.2 4.3 18.6 18.6 0 0 0-5.8-.2 30 30 0 0 0-1.8-4.2 8 8 0 0 1 6.4.1zM12 4a8 8 0 0 1 3.5.8 31 31 0 0 1-1.9 4.3A30 30 0 0 0 7.3 7.4 8 8 0 0 1 12 4zM5.3 8.8a28 28 0 0 1 6.7 1.7 31 31 0 0 1 .8 2.1H5.6a8 8 0 0 1-.3-3.8zm.3 5.8h7.5a28 28 0 0 1-.6 3.2 30 30 0 0 1-6.2 1.8 8 8 0 0 1-.7-5zm8.7 5.5a28 28 0 0 0 5.5-1.5 8 8 0 0 1-5.8 3.2 28 28 0 0 0 .3-1.7z" />
        </svg>
      )
    case 'behance':
      return (
        <svg {...common}>
          <path d="M8.3 11.2c1.1 0 1.9-.5 1.9-1.4S9.3 8.4 8 8.4H5.6v2.8h2.7zm-.2 4.8c1.3 0 2.1-.6 2.1-1.6s-.9-1.5-2.3-1.5H5.6v3.1h2.5zM2.5 5h7.2c2.4 0 4 1.2 4 3.2a2.8 2.8 0 0 1-2 2.8v.1a3.1 3.1 0 0 1 2.5 3.2c0 2.3-1.9 3.7-4.7 3.7H2.5V5zm12.3 7.8h5.5a2.3 2.3 0 0 0-2.3-2.1 2.4 2.4 0 0 0-2.4 2.1h-.8zm5.8-1.5A3.7 3.7 0 0 1 17.4 18c-2.4 0-4.1-1.6-4.1-4s1.7-4 4.1-4a3.8 3.8 0 0 1 3.7 2.5h-2.5a1.5 1.5 0 0 0-1.4-.9 1.7 1.7 0 0 0-1.7 1.7zm-1.6-5.8V4.2h5.1V5.5h-5.1z" />
        </svg>
      )
    case 'medium':
      return (
        <svg {...common}>
          <path d="M4.2 7.4A.9.9 0 0 0 4 6.6V5.8h5.2l3.9 9.2 3.5-9.2H22v.8a1.7 1.7 0 0 1-.7 1.3 2.1 2.1 0 0 0-.7 1.5v7.2a2.1 2.1 0 0 0 .7 1.5 1.7 1.7 0 0 1 .7 1.3v.8h-6.2v-.8a1.7 1.7 0 0 1 .7-1.3 2.2 2.2 0 0 0 .6-1.5V9.4l-4.2 10.8h-.7L6.7 9.2v7.4c0 .5.1 1 .5 1.3l1.3 1.6v.8H2v-.8l1.3-1.6a1.8 1.8 0 0 0 .4-1.3V8.5a1.5 1.5 0 0 0-.5-1.1z" />
        </svg>
      )
    case 'telegram':
      return (
        <svg {...common}>
          <path d="M21.5 4.3 3.7 11.2c-1.2.5-1.2 1.1-.2 1.4l4.6 1.4 1.8 5.4c.2.6.4.8 1 .8.5 0 .7-.2 1-.6l2.6-2.5 5.4 4c1 .5 1.7.3 2-.9L23 5.5c.3-1.3-.5-1.9-1.5-1.2z" />
        </svg>
      )
    case 'amazon':
      return (
        <svg {...common}>
          <path d="M15.7 12.7c-1.9.9-4.3 1.4-6.5 1.4a13 13 0 0 1-6.2-1.6.6.6 0 0 0-.7.1.6.6 0 0 0 .1.8 14.2 14.2 0 0 0 7.8 2.2c2.4 0 5-.6 7.1-1.8a.6.6 0 0 0 .1-.9.6.6 0 0 0-.7-.2zm2 2.2a.5.5 0 0 0-.6 0c-.2.1-1.7 1-3.8 1.5a16.5 16.5 0 0 1-8.2.2.5.5 0 0 0-.5.6.5.5 0 0 0 .6.4 17.4 17.4 0 0 0 9-.3c2.3-.6 4-1.5 4.1-1.6a.5.5 0 0 0-.6-.8zM13.5 4.5c-1.8-.2-3.3.6-3.9 2.4l1.1.4c.4-1.2 1.3-1.7 2.7-1.5 1.3.2 2 1 2 2.3v.9c-1.9-.1-4 .4-4 2.5 0 1.5 1.1 2.5 2.8 2.5a3.2 3.2 0 0 0 2.7-1.4h.1v.8h1.2V8.3c0-2.3-1.3-3.6-3.7-3.8zm1.9 5.2a2 2 0 0 1-1.7 2.1c-.9 0-1.5-.5-1.5-1.3 0-1.3 1.4-1.6 3.2-1.5v.7z" />
        </svg>
      )
    case 'threads':
      return (
        <svg {...common}>
          <path d="M16.5 10.3a7 7 0 0 0-.3-1.4A5.2 5.2 0 0 0 12 6.3c-3 0-4.9 2.1-4.9 5.3 0 3.1 1.8 5.2 4.8 5.2a5 5 0 0 0 3.9-1.7l-1-.9a3.7 3.7 0 0 1-2.9 1.2c-2 0-3.3-1.4-3.3-3.8s1.3-3.8 3.4-3.8a3.5 3.5 0 0 1 3.1 2.1 7.5 7.5 0 0 0-2.4-.3c-1.7 0-3 1-3 2.5 0 1.4 1 2.2 2.3 2.2a2.3 2.3 0 0 0 1.6-.6 3.3 3.3 0 0 0 1-.9 6.2 6.2 0 0 0 .9-3.1zm2.8.2A7.5 7.5 0 0 1 12 20.2 8.2 8.2 0 0 1 3.8 12 8.2 8.2 0 0 1 12 3.8a7.5 7.5 0 0 1 7.3 6.7z" />
        </svg>
      )
    case 'etsy':
      return (
        <svg {...common}>
          <path d="M4 5.5h9.2c2.7 0 4.4 1.4 4.4 3.7a3.4 3.4 0 0 1-2.3 3.3v.1a3.6 3.6 0 0 1 2.8 3.6c0 2.6-2.1 4.3-5.2 4.3H4V5.5zm3.1 5.6h5c1.3 0 2-.6 2-1.6s-.8-1.5-2.1-1.5H7.1v3.1zm0 6.7h5.4c1.4 0 2.3-.7 2.3-1.8s-1-1.7-2.5-1.7H7.1v3.5z" />
        </svg>
      )
    default:
      return null
  }
}

export const SOCIAL_PLATFORMS: PlatformMeta[] = [
  { id: 'facebook', label: 'Facebook' },
  { id: 'x', label: 'X' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'pinterest', label: 'Pinterest' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'spotify', label: 'Spotify' },
  { id: 'snapchat', label: 'Snapchat' },
  { id: 'reddit', label: 'Reddit' },
  { id: 'discord', label: 'Discord' },
  { id: 'github', label: 'GitHub' },
  { id: 'dribbble', label: 'Dribbble' },
  { id: 'behance', label: 'Behance' },
  { id: 'medium', label: 'Medium' },
  { id: 'apple', label: 'Apple', Lucide: Apple },
  { id: 'telegram', label: 'Telegram' },
  { id: 'amazon', label: 'Amazon' },
  { id: 'threads', label: 'Threads' },
  { id: 'etsy', label: 'Etsy' },
  { id: 'website', label: 'Site web', Lucide: Globe },
  { id: 'podcast', label: 'Podcast', Lucide: Podcast },
]

export function socialPlatformMeta(id: string): PlatformMeta {
  return SOCIAL_PLATFORMS.find((item) => item.id === id) ?? {
    id: 'website',
    label: id || 'Lien',
    Lucide: Share2,
  }
}

export function isSocialPlatformId(value: string): value is SocialPlatformId {
  return SOCIAL_PLATFORMS.some((item) => item.id === value)
}

export function SocialPlatformIcon({
  platform,
  size = 18,
  className,
}: {
  platform: string
  size?: number
  className?: string
}) {
  const meta = socialPlatformMeta(platform)
  const brandIds = new Set<SocialPlatformId>([
    'facebook',
    'x',
    'instagram',
    'linkedin',
    'youtube',
    'pinterest',
    'tiktok',
    'spotify',
    'snapchat',
    'reddit',
    'discord',
    'github',
    'dribbble',
    'behance',
    'medium',
    'telegram',
    'amazon',
    'threads',
    'etsy',
  ])
  if (brandIds.has(meta.id)) {
    return (
      <span className={className}>
        <BrandGlyph platform={meta.id} size={size} />
      </span>
    )
  }
  const Icon = meta.Lucide ?? Share2
  return <Icon size={size} strokeWidth={2} className={className} aria-hidden />
}

export function createDefaultSocialLinks(): EndingSocialLink[] {
  return [
    { id: `social-${Date.now()}-fb`, platform: 'facebook', url: '' },
    { id: `social-${Date.now()}-x`, platform: 'x', url: '' },
    { id: `social-${Date.now()}-ig`, platform: 'instagram', url: '' },
  ]
}

export function parseIconStyle(raw: unknown): EndingIconStyle | undefined {
  if (raw === 'solid' || raw === 'outline' || raw === 'clear') return raw
  return undefined
}

export function parseSocialLinks(raw: unknown): EndingSocialLink[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const next: EndingSocialLink[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const row = item as Record<string, unknown>
    const platform = typeof row.platform === 'string' ? row.platform : ''
    if (!isSocialPlatformId(platform)) continue
    const id =
      typeof row.id === 'string' && row.id.trim()
        ? row.id.trim()
        : `social-${platform}-${next.length}`
    const url = typeof row.url === 'string' ? row.url.trim() : ''
    next.push({ id, platform, url })
  }
  return next.length > 0 ? next : undefined
}
