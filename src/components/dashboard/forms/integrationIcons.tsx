import type { ReactNode } from 'react'
import {
  siAirtable,
  siAsana,
  siBrevo,
  siClickup,
  siDiscord,
  siDropbox,
  siFacebook,
  siFirebase,
  siGoogledocs,
  siGoogledrive,
  siGooglesheets,
  siGoogletagmanager,
  siHubspot,
  siIntercom,
  siLinear,
  siMailchimp,
  siMake,
  siNotion,
  siShopify,
  siSquare,
  siTrello,
  siZapier,
  siZendesk,
} from 'simple-icons'

type SimpleIcon = { path: string; hex: string }

function SimpleBrand({ icon, className = 'h-8 w-8' }: { icon: SimpleIcon; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d={icon.path} fill={`#${icon.hex}`} />
    </svg>
  )
}

function SlackIcon({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path fill="#E01E5A" d="M6.5 15.2a1.7 1.7 0 1 1-1.7-1.7h1.7v1.7Zm.85 0a1.7 1.7 0 1 1 3.4 0v4.25a1.7 1.7 0 1 1-3.4 0V15.2Z" />
      <path fill="#36C5F0" d="M8.85 6.5a1.7 1.7 0 1 1 1.7-1.7v1.7H8.85Zm0 .85a1.7 1.7 0 1 1 0 3.4H4.6a1.7 1.7 0 1 1 0-3.4h4.25Z" />
      <path fill="#2EB67D" d="M17.5 8.85a1.7 1.7 0 1 1 1.7 1.7h-1.7V8.85Zm-.85 0a1.7 1.7 0 1 1-3.4 0V4.6a1.7 1.7 0 1 1 3.4 0v4.25Z" />
      <path fill="#ECB22E" d="M15.15 17.5a1.7 1.7 0 1 1-1.7 1.7v-1.7h1.7Zm0-.85a1.7 1.7 0 1 1 0-3.4h4.25a1.7 1.7 0 1 1 0 3.4H15.15Z" />
    </svg>
  )
}

function MondayIcon({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <circle cx="5.5" cy="16" r="2.2" fill="#FF3D57" />
      <circle cx="12" cy="10.5" r="2.2" fill="#FFCB00" />
      <circle cx="18.5" cy="7.5" r="2.2" fill="#00D647" />
    </svg>
  )
}

function ExcelIcon({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect x="3" y="3" width="18" height="18" rx="2" fill="#217346" />
      <path
        d="M8 7.5 11.5 12 8 16.5M11.5 7.5H16v9h-4.5"
        stroke="#fff"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  )
}

function TeamsIcon({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect x="8" y="7" width="11" height="11" rx="2" fill="#5059C9" />
      <circle cx="16.5" cy="5.5" r="2.2" fill="#7B83EB" />
      <rect x="4" y="9" width="8" height="9" rx="1.5" fill="#7B83EB" />
      <text x="12.5" y="14.5" textAnchor="middle" fill="#fff" fontSize="5.5" fontWeight="700">
        T
      </text>
    </svg>
  )
}

function SalesforceIcon({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="#00A1E0"
        d="M10.2 7.2c.7-1.2 2-2 3.5-2 1.6 0 3 .9 3.6 2.2.6-.3 1.3-.4 2-.4 2.3 0 4.1 1.8 4.1 4.1 0 2.2-1.8 4-4 4.1H7.4C5 15.1 3 13 3 10.5c0-2.3 1.7-4.2 4-4.5.7-1.2 2-2 3.4-1.9.6 0 1.2.2 1.8.6z"
      />
    </svg>
  )
}

function TwilioIcon({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="10" fill="#F22F46" />
      <circle cx="8.5" cy="8.5" r="1.6" fill="#fff" />
      <circle cx="15.5" cy="8.5" r="1.6" fill="#fff" />
      <circle cx="8.5" cy="15.5" r="1.6" fill="#fff" />
      <circle cx="15.5" cy="15.5" r="1.6" fill="#fff" />
    </svg>
  )
}

function AmazonS3Icon({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path fill="#569A31" d="M4 7.5 12 4l8 3.5v9L12 20l-8-3.5v-9z" />
      <path fill="#8C4FFF" d="M12 4v16M4 7.5l8 3.5 8-3.5" opacity=".9" />
      <path fill="#fff" d="M8.5 10.2h7v1.4h-7zm0 2.6h7v1.4h-7z" opacity=".85" />
    </svg>
  )
}

function OneDriveIcon({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="#0078D4"
        d="M9.2 16.8c-2.4 0-4.4-1.8-4.4-4.1 0-1.8 1.2-3.4 2.9-4 .6-2.2 2.6-3.7 4.9-3.7 2.1 0 3.9 1.2 4.7 3 .4-.1.8-.2 1.2-.2 2.2 0 4 1.8 4 4 0 .2 0 .4-.1.6H9.2z"
      />
    </svg>
  )
}

function SendGridIcon({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect x="3" y="3" width="7" height="7" rx="1.2" fill="#1A82E2" />
      <rect x="14" y="3" width="7" height="7" rx="1.2" fill="#1A82E2" opacity=".55" />
      <rect x="3" y="14" width="7" height="7" rx="1.2" fill="#1A82E2" opacity=".55" />
      <rect x="14" y="14" width="7" height="7" rx="1.2" fill="#1A82E2" />
    </svg>
  )
}

function ActiveCampaignIcon({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect x="2" y="2" width="20" height="20" rx="4" fill="#356AE6" />
      <path fill="#fff" d="M7 16 12 6l5 10h-2.1l-.9-1.9H10l-.9 1.9H7zm4.2-3.5h1.6L12 9.4l-.8 3.1z" />
    </svg>
  )
}

function KlaviyoIcon({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path fill="#111" d="M4 4h10l6 8-6 8H4V4z" />
      <path fill="#fff" d="M7 7h5.2L16 12l-3.8 5H7V7z" opacity=".15" />
    </svg>
  )
}

function PipedriveIcon({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="10" fill="#017737" />
      <path fill="#fff" d="M8 8h5.2c2 0 3.3 1.2 3.3 3s-1.3 3-3.3 3H10.5V16H8V8zm2.5 2v2.5H13c.9 0 1.4-.5 1.4-1.25S13.9 10 13 10h-2.5z" />
    </svg>
  )
}

function FreshdeskIcon({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="10" fill="#25C16F" />
      <path fill="#fff" d="M8 8h8v2.2H10.4V11H15v2H10.4v2.8H16V18H8V8z" />
    </svg>
  )
}

function AttioIcon({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect x="3" y="3" width="18" height="18" rx="4" fill="#1F1F1F" />
      <path fill="#fff" d="M7.5 16 12 7l4.5 9h-2.2l-.8-1.7h-3l-.8 1.7H7.5zm3.4-3.3h2.2L12 10.2l-.9 2.5z" />
    </svg>
  )
}

function SmartSuiteIcon({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <circle cx="8" cy="8" r="3.2" fill="#6C5CE7" />
      <circle cx="16" cy="8" r="3.2" fill="#00CEC9" />
      <circle cx="8" cy="16" r="3.2" fill="#FD79A8" />
      <circle cx="16" cy="16" r="3.2" fill="#FDCB6E" />
    </svg>
  )
}

function WebhookIcon({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <circle cx="12" cy="6.5" r="2.4" fill="#64748B" />
      <circle cx="6.5" cy="16.5" r="2.4" fill="#64748B" />
      <circle cx="17.5" cy="16.5" r="2.4" fill="#64748B" />
      <path
        d="M12 8.9v3.2M12 12.1 8.2 15M12 12.1l3.8 2.9"
        stroke="#64748B"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  )
}

function PdfIcon({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path fill="#E11D48" d="M6 3h8l4 4v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" />
      <path fill="#fff" d="M13 3v4h4" opacity=".35" />
      <text x="12" y="16" textAnchor="middle" fill="#fff" fontSize="5.5" fontWeight="700">
        PDF
      </text>
    </svg>
  )
}

function DatabaseIcon({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect x="3" y="3" width="18" height="18" rx="3" fill="#16A34A" />
      <path stroke="#fff" strokeWidth="1.6" d="M8 3v18M3 9h18M3 15h18" opacity=".9" />
    </svg>
  )
}

function RelayIcon({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect x="3" y="3" width="18" height="18" rx="5" fill="#3B82F6" />
      <path
        fill="#fff"
        d="M8 12a4 4 0 0 1 4-4h1v2h-1a2 2 0 1 0 0 4h1v2h-1a4 4 0 0 1-4-4zm3-1h2v2h-2zm3 0h1a2 2 0 1 1 0 4h-1v2h1a4 4 0 0 0 0-8h-1v2z"
      />
    </svg>
  )
}

function DocumintIcon({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect x="4" y="3" width="16" height="18" rx="2" fill="#6366F1" />
      <path stroke="#fff" strokeWidth="1.6" strokeLinecap="round" d="M8 8h8M8 12h8M8 16h5" />
    </svg>
  )
}

const simpleMap: Record<string, SimpleIcon> = {
  airtable: siAirtable,
  notion: siNotion,
  googlesheets: siGooglesheets,
  hubspot: siHubspot,
  googledrive: siGoogledrive,
  mailchimp: siMailchimp,
  dropbox: siDropbox,
  googledocs: siGoogledocs,
  intercom: siIntercom,
  linear: siLinear,
  zendesk: siZendesk,
  trello: siTrello,
  brevo: siBrevo,
  discord: siDiscord,
  clickup: siClickup,
  zapier: siZapier,
  make: siMake,
  asana: siAsana,
  firebase: siFirebase,
  shopify: siShopify,
  square: siSquare,
  facebook: siFacebook,
  tagmanager: siGoogletagmanager,
}

const customMap: Record<string, (props: { className?: string }) => ReactNode> = {
  slack: SlackIcon,
  monday: MondayIcon,
  excel: ExcelIcon,
  teams: TeamsIcon,
  salesforce: SalesforceIcon,
  twilio: TwilioIcon,
  amazons3: AmazonS3Icon,
  onedrive: OneDriveIcon,
  sendgrid: SendGridIcon,
  activecampaign: ActiveCampaignIcon,
  klaviyo: KlaviyoIcon,
  pipedrive: PipedriveIcon,
  freshdesk: FreshdeskIcon,
  attio: AttioIcon,
  smartsuite: SmartSuiteIcon,
  webhook: WebhookIcon,
  pdf: PdfIcon,
  database: DatabaseIcon,
  relay: RelayIcon,
  documint: DocumintIcon,
}

export function IntegrationBrandIcon({
  id,
  className = 'h-8 w-8',
}: {
  id: string
  className?: string
}) {
  const Custom = customMap[id]
  if (Custom) return <>{Custom({ className })}</>

  const simple = simpleMap[id]
  if (simple) return <SimpleBrand icon={simple} className={className} />

  return (
    <span
      className={`inline-flex items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600 ${className}`}
    >
      ?
    </span>
  )
}

/** Petites icônes pour les chaînes de workflows */
export function WorkflowStepIcon({
  type,
  className = 'h-6 w-6',
}: {
  type: 'form' | 'email' | 'clock' | 'filter' | 'people' | 'calendar' | 'slack' | 'ai' | 'more'
  className?: string
}) {
  if (type === 'slack') return <SlackIcon className={className} />

  const styles: Record<string, { bg: string; path: ReactNode }> = {
    form: {
      bg: 'bg-blue-500',
      path: (
        <path
          stroke="#fff"
          strokeWidth="1.6"
          strokeLinecap="round"
          d="M8 7h8M8 11h8M8 15h5"
          fill="none"
        />
      ),
    },
    email: {
      bg: 'bg-violet-500',
      path: (
        <path
          stroke="#fff"
          strokeWidth="1.5"
          strokeLinejoin="round"
          d="M6 8h12v8H6V8zm0 0 6 4 6-4"
          fill="none"
        />
      ),
    },
    clock: {
      bg: 'bg-amber-400',
      path: (
        <>
          <circle cx="12" cy="12" r="6" stroke="#fff" strokeWidth="1.6" fill="none" />
          <path stroke="#fff" strokeWidth="1.6" strokeLinecap="round" d="M12 9v3.5l2 1.5" />
        </>
      ),
    },
    filter: {
      bg: 'bg-emerald-500',
      path: <path fill="#fff" d="M7 7h10l-3.5 4.5V17l-3-1.5v-4L7 7z" />,
    },
    people: {
      bg: 'bg-emerald-500',
      path: (
        <path
          fill="#fff"
          d="M9.5 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm5 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM6.5 16c0-1.7 1.6-3 3-3h.5c.6.4 1.3.6 2 .6s1.4-.2 2-.6h.5c1.4 0 3 1.3 3 3v1h-11v-1z"
        />
      ),
    },
    calendar: {
      bg: 'bg-emerald-500',
      path: (
        <>
          <rect x="6" y="7" width="12" height="11" rx="1.5" stroke="#fff" strokeWidth="1.5" fill="none" />
          <path stroke="#fff" strokeWidth="1.5" d="M6 10.5h12M9 5.5v3M15 5.5v3" />
        </>
      ),
    },
    ai: {
      bg: 'bg-violet-500',
      path: (
        <path
          fill="#fff"
          d="M12 6.5 13.2 10h3.5l-2.8 2.1 1.1 3.4L12 13.6 8.9 15.5l1.1-3.4L7.2 10h3.5L12 6.5z"
        />
      ),
    },
    more: {
      bg: 'bg-slate-400',
      path: (
        <>
          <circle cx="8" cy="12" r="1.2" fill="#fff" />
          <circle cx="12" cy="12" r="1.2" fill="#fff" />
          <circle cx="16" cy="12" r="1.2" fill="#fff" />
        </>
      ),
    },
  }

  const style = styles[type]
  return (
    <span className={`inline-flex items-center justify-center rounded-md ${style.bg} ${className}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-full w-full p-0.5">
        {style.path}
      </svg>
    </span>
  )
}

export { SlackIcon }
