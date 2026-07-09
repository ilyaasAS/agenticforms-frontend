import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AgenticFormsLogo } from '../home/AgenticFormsLogo'
import { AuthShowcasePanel } from './AuthShowcasePanel'

type AuthLayoutProps = {
  title: string
  children: ReactNode
}

export function AuthLayout({ title, children }: AuthLayoutProps) {
  return (
    <main className="flex min-h-screen bg-white text-black">
      <div className="flex w-full flex-1 flex-col lg:w-1/2">
        <div className="flex flex-1 flex-col justify-start px-6 pt-4 pb-12 sm:px-10 sm:pt-5 md:px-16 md:pt-6 lg:px-20 lg:pt-8">
          <Link
            to="/"
            className="mb-6 flex items-center gap-3 self-start transition hover:opacity-80"
          >
            <AgenticFormsLogo />
            <span className="text-xl font-semibold tracking-tight md:text-2xl">
              AgenticForms
            </span>
          </Link>

          <div className="mx-auto w-full max-w-md">
            <h1 className="text-center text-2xl font-semibold tracking-tight md:text-3xl">
              {title}
            </h1>
            {children}
          </div>
        </div>
      </div>

      <AuthShowcasePanel />
    </main>
  )
}
