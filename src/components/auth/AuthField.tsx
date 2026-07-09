type AuthFieldProps = {
  id: string
  label: string
  type?: 'text' | 'email' | 'password'
}

export function AuthField({ id, label, type = 'text' }: AuthFieldProps) {
  return (
    <input
      id={id}
      type={type}
      placeholder={label}
      className="w-full rounded-full border border-black/15 bg-white px-5 py-3.5 text-sm text-black outline-none transition placeholder:text-black/45 focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
    />
  )
}
