type IconProps = {
  className?: string
}

export function TypeformIcon({ className = 'h-8 w-8' }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="15" fill="#262627" />
      <text
        x="16"
        y="21"
        textAnchor="middle"
        fill="white"
        fontSize="14"
        fontWeight="700"
        fontFamily="system-ui, sans-serif"
      >
        T
      </text>
    </svg>
  )
}

export function JotformIcon({ className = 'h-8 w-8' }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect x="4" y="6" width="8" height="20" rx="2" fill="#FF6100" transform="rotate(-18 8 16)" />
      <rect x="12" y="4" width="8" height="22" rx="2" fill="#FFB800" transform="rotate(-18 16 15)" />
      <rect x="20" y="2" width="8" height="24" rx="2" fill="#0099FF" transform="rotate(-18 24 14)" />
    </svg>
  )
}

export function SurveyMonkeyIcon({ className = 'h-8 w-8' }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="15" fill="#00BF6F" />
      <ellipse cx="16" cy="18" rx="8" ry="7" fill="#0B3D2E" />
      <circle cx="12.5" cy="12.5" r="2.2" fill="#0B3D2E" />
      <circle cx="19.5" cy="12.5" r="2.2" fill="#0B3D2E" />
      <circle cx="12.5" cy="12.5" r="0.8" fill="#fff" />
      <circle cx="19.5" cy="12.5" r="0.8" fill="#fff" />
      <ellipse cx="16" cy="20.5" rx="2.2" ry="1.4" fill="#00BF6F" />
    </svg>
  )
}

export function GoogleFormsIcon({ className = 'h-8 w-8' }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path
        d="M8 4h11l5 5v19a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"
        fill="#673AB7"
      />
      <path d="M19 4v5h5" fill="#9C27B0" />
      <rect x="10" y="13" width="12" height="2" rx="1" fill="#fff" />
      <rect x="10" y="17" width="9" height="2" rx="1" fill="#fff" />
      <rect x="10" y="21" width="11" height="2" rx="1" fill="#fff" />
    </svg>
  )
}

export function TallyIcon({ className = 'h-8 w-8' }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path
        d="M16 4l2.4 7.2L26 13.6l-7.2 2.4L16 28l-2.4-11.999L6 13.6l7.6-2.4L16 4Z"
        fill="#000"
      />
    </svg>
  )
}

export function PaperformIcon({ className = 'h-8 w-8' }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M8 6h16l-4 10 4 10H8l4-10L8 6Z" fill="#FF6B35" />
    </svg>
  )
}

export function UrlLinkIcon({ className = 'h-8 w-8' }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <path
        d="M13 19l6-6M14 12l-1.5-1.5a4 4 0 0 0-5.7 5.7L9 18.5M18 20l1.5 1.5a4 4 0 0 0 5.7-5.7L23 13.5"
        stroke="#7C3AED"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function MagicWandIcon({ className = 'h-7 w-7' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path
        d="M4 20l9-9M14.5 5.5l1 1M17.5 8.5l1 1"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M15 3l.6 1.8L17.5 5.5 15.6 6.1 15 8l-.6-1.9L12.5 5.5l1.9-.6L15 3Z"
        fill="currentColor"
      />
      <path d="M19 10l.4 1.2L20.5 11.5 19.4 12 19 13.2l-.4-1.2L17.5 11.5l1.1-.3L19 10Z" fill="currentColor" />
      <path
        d="M13.5 10.5l6 6a1.2 1.2 0 0 1-1.7 1.7l-6-6"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function PdfFormIcon({ className = 'h-7 w-7' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="5" y="3" width="14" height="18" rx="2.5" fill="#3B82F6" />
      <path d="M8 9h8M8 12h6M8 15h7" stroke="white" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

export function AgenticFormsBadge({ className = 'h-8' }: IconProps) {
  return (
    <span
      className={`inline-flex items-center rounded-md bg-amber-300 px-2 py-1 text-xs font-bold text-slate-900 ${className}`}
    >
      AgenticForms
    </span>
  )
}
