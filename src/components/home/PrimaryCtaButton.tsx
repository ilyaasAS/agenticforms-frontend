import { Link } from 'react-router-dom'

type PrimaryCtaButtonProps = {
  to: string
  label: string
  className?: string
}

export function PrimaryCtaButton({
  to,
  label,
  className = '',
}: PrimaryCtaButtonProps) {
  return (
    <Link
      to={to}
      className={[
        'inline-flex items-center justify-center rounded-xl px-7 py-4 text-base font-semibold',
        'bg-[#1e5eff] text-white shadow-sm transition-all duration-200 hover:bg-[#124be3]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e5eff] focus-visible:ring-offset-2',
        className,
      ].join(' ')}
    >
      {label}
    </Link>
  )
}
