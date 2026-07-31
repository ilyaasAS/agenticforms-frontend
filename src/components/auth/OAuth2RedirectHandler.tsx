import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import {
  clearOAuthReturnPath,
  getOAuthReturnPath,
  useAuth,
} from '../../auth/AuthContext'
import { safeInternalPath } from '../../auth/safePath'
import { clearStoredToken } from '../../auth/tokenStorage'

export function OAuth2RedirectHandler() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { completeOAuth, isAuthenticated } = useAuth()
  const [failed, setFailed] = useState(false)
  const [processing, setProcessing] = useState(true)
  const [destination, setDestination] = useState('/dashboard')
  const hasExchangedRef = useRef(false)

  useEffect(() => {
    let cancelled = false

    async function complete() {
      if (hasExchangedRef.current) {
        return
      }
      hasExchangedRef.current = true

      const params = new URLSearchParams(window.location.search)
      const code = searchParams.get('code') || params.get('code')
      const error = searchParams.get('error') || params.get('error')
      const returnTo = safeInternalPath(getOAuthReturnPath(), '/dashboard')
      clearOAuthReturnPath()

      window.history.replaceState({}, document.title, '/oauth2/redirect')

      if (error || !code) {
        clearStoredToken()
        if (!cancelled) {
          setFailed(true)
          setProcessing(false)
        }
        return
      }

      try {
        await completeOAuth(code)
        if (!cancelled) {
          setDestination(returnTo)
          setProcessing(false)
          navigate(returnTo, { replace: true })
        }
      } catch {
        clearStoredToken()
        if (!cancelled) {
          setFailed(true)
          setProcessing(false)
        }
      }
    }

    void complete()

    return () => {
      cancelled = true
    }
  }, [searchParams, completeOAuth, navigate])

  if (failed) {
    return <Navigate to="/login?error=oauth_failed" replace />
  }

  if (!processing && isAuthenticated) {
    return <Navigate to={destination} replace />
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-white text-sm text-black/60">
      Connexion en cours…
    </div>
  )
}
