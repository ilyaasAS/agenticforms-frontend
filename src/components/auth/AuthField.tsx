import type { ChangeEvent } from 'react'

type AuthFieldProps = {
  id: string
  label: string
  type?: 'text' | 'email' | 'password'
  value?: string
  onChange?: (value: string) => void
  autoComplete?: string
  placeholder?: string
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
  placeholder,
  required,
  minLength,
}: AuthFieldProps) {
  const isControlled = value !== undefined

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block px-1 text-sm font-medium text-black/70">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        placeholder={placeholder}
        {...(isControlled
          ? {
              value,
              onChange: (event: ChangeEvent<HTMLInputElement>) => onChange?.(event.target.value),
            }
          : {})}
        autoComplete={autoComplete}
        required={required}
        minLength={minLength}
        className="w-full rounded-full border border-black/15 bg-white px-5 py-3.5 text-sm text-black outline-none transition placeholder:text-black/35 focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
      />
    </div>
  )
}
