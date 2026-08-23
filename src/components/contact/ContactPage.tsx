import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { submitContact } from '../../api/contactApi'
import { toUserFacingErrorMessage } from '../../api/client'
import { AuthField } from '../auth/AuthField'
import { HomeFooter } from '../home/HomeFooter'
import { HomeNavbar } from '../home/HomeNavbar'

export function ContactPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSuccess(null)
    setLoading(true)

    try {
      const response = await submitContact({
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
      })
      setSuccess(response.message)
      setName('')
      setEmail('')
      setSubject('')
      setMessage('')
    } catch (err) {
      setError(toUserFacingErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-screen flex-col bg-white text-black antialiased font-sans">
      <HomeNavbar loginTo="/login" signupTo="/register" />

      <div className="flex flex-1 flex-col justify-center px-6 py-10 sm:px-10 md:px-16 lg:px-20">
        <div className="mx-auto w-full max-w-md">
          <Link
            to="/"
            className="group mb-10 inline-flex items-center gap-1.5 text-sm text-slate-500 transition hover:text-slate-900"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="h-4 w-4 transition group-hover:-translate-x-0.5"
            >
              <path d="M19 12H5" />
              <path d="m12 19-7-7 7-7" />
            </svg>
            Retour à l&apos;accueil
          </Link>

          <h1 className="text-center text-2xl font-semibold tracking-tight md:text-3xl">
            Contact
          </h1>

          <div className="mt-8 space-y-4">
            <p className="text-center text-sm text-black/70">
              Une question ? Envoyez-nous un message, nous vous répondrons rapidement.
            </p>

            {success ? (
              <p
                className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
                role="status"
              >
                {success}
              </p>
            ) : null}

            {error ? (
              <p
                className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                role="alert"
              >
                {error}
              </p>
            ) : null}

            <form className="space-y-4" onSubmit={handleSubmit} noValidate>
              <AuthField
                id="name"
                label="Nom"
                value={name}
                onChange={setName}
                autoComplete="name"
                required
              />
              <AuthField
                id="email"
                label="Email"
                type="email"
                value={email}
                onChange={setEmail}
                autoComplete="email"
                required
              />
              <AuthField
                id="subject"
                label="Objet"
                value={subject}
                onChange={setSubject}
                required
              />
              <textarea
                id="message"
                name="message"
                rows={5}
                placeholder="Message"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                required
                className="w-full resize-y rounded-2xl border border-black/15 bg-white px-5 py-3.5 text-sm text-black outline-none transition placeholder:text-black/45 focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
              />

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-[#2563eb] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Envoi…' : 'Envoyer'}
              </button>
            </form>
          </div>
        </div>
      </div>

      <HomeFooter />
    </main>
  )
}
