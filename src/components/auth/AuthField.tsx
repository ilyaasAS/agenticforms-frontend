import type { ChangeEvent } from 'react'

type AuthFieldProps = {
  id: string
  label: string
  type?: 'text' | 'email' | 'password'
  value?: string
  onChange?: (value: string) => void
  autoComplete?: string
  required?: boolean
  minLength?: number
}

export function AuthField({
  id,
  label,
  type = 'text',
  value,
  onChange,
  autoComplete,
  required,
  minLength,
}: AuthFieldProps) {
  const isControlled = value !== undefined

  return (
    <input
      id={id}
      name={id}
      type={type}
      {...(isControlled
        ? {
            value,
            onChange: (event: ChangeEvent<HTMLInputElement>) => onChange?.(event.target.value),
          }
        : {})}
      placeholder={label}
      autoComplete={autoComplete}
      required={required}
      minLength={minLength}
      className="w-full rounded-full border border-black/15 bg-white px-5 py-3.5 text-sm text-black outline-none transition placeholder:text-black/45 focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
    />
  )
}
