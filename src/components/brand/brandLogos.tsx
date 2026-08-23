type BrandLogoProps = {
  className?: string
}

function BrandImage({
  src,
  className = 'h-8 w-8',
}: {
  src: string
  className?: string
}) {
  return (
    <img
      src={src}
      alt=""
      aria-hidden
      draggable={false}
      className={`inline-block shrink-0 object-contain ${className}`}
    />
  )
}

/** Logos officiels (assets SVG/PNG dans /public/brands/). */

export function GoogleCalendarLogo({ className = 'h-8 w-8' }: BrandLogoProps) {
  return <BrandImage src="/brands/google-calendar.svg" className={className} />
}

export function OutlookLogo({ className = 'h-8 w-8' }: BrandLogoProps) {
  return <BrandImage src="/brands/outlook.svg" className={className} />
}

export function CalendlyLogo({ className = 'h-12 w-12' }: BrandLogoProps) {
  return <BrandImage src="/brands/calendly.svg" className={className} />
}

export function CalComLogo({ className = 'h-12 w-12' }: BrandLogoProps) {
  return <BrandImage src="/brands/caldotcom.png" className={className} />
}

export function ZoomLogo({ className = 'h-6 w-6' }: BrandLogoProps) {
  return <BrandImage src="/brands/zoom.svg" className={className} />
}

export function GoogleMeetLogo({ className = 'h-6 w-6' }: BrandLogoProps) {
  return <BrandImage src="/brands/google-meet.svg" className={className} />
}

export function MicrosoftTeamsLogo({ className = 'h-6 w-6' }: BrandLogoProps) {
  return <BrandImage src="/brands/microsoft-teams.svg" className={className} />
}

export function AirtableLogo({ className = 'h-8 w-8' }: BrandLogoProps) {
  return <BrandImage src="/brands/airtable.svg" className={className} />
}

export function SlackLogo({ className = 'h-8 w-8' }: BrandLogoProps) {
  return <BrandImage src="/brands/slack.svg" className={className} />
}

export function HubSpotLogo({ className = 'h-8 w-8' }: BrandLogoProps) {
  return <BrandImage src="/brands/hubspot.svg" className={className} />
}

/** Calendly compact — sidebar éditeur. */
export function CalendlyMark({ className = 'h-7 w-7' }: BrandLogoProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden ${className}`}
    >
      <BrandImage src="/brands/calendly.svg" className="h-full w-full" />
    </span>
  )
}
