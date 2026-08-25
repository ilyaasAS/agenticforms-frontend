import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  exchangeOAuthCode,
  fetchMe,
  login as loginRequest,
  logoutRequest,
  register as registerRequest,
  unlinkOAuthProvider as unlinkOAuthRequest,
} from '../api/authApi'
import { warmCsrf } from '../api/client'
import { ApiError, type AuthUser, type UserProfile } from './types'
import { clearStoredToken } from './tokenStorage'

type AuthContextValue = {
  user: AuthUser | null
  isAuthenticated: boolean
  /** True tant que GET /auth/me n'a pas répondu (évite le flash Navbar). */
  isBootstrapping: boolean
  /** Alias explicite de isBootstrapping. */
  isAuthLoading: boolean
  login: (email: string, password: string, rememberMe?: boolean) => Promise<void>
  /** Crée le compte et envoie l'e-mail de vérification (pas de session). */
  register: (email: string, password: string) => Promise<void>
  completeOAuth: (code: string) => Promise<void>
  refreshProfile: () => Promise<void>
  unlinkOAuthProvider: (provider: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

const OAUTH_RETURN_KEY = 'af_oauth_return'

export function getOAuthReturnPath(): string | null {
  try {
    return sessionStorage.getItem(OAUTH_RETURN_KEY)
  } catch {
    return null
  }
}

export function setOAuthReturnPath(path: string): void {
  try {
    sessionStorage.setItem(OAUTH_RETURN_KEY, path)
  } catch {
    // ignore
  }
}

export function clearOAuthReturnPath(): void {
  try {
    sessionStorage.removeItem(OAUTH_RETURN_KEY)
  } catch {
    // ignore
  }
}

function toAuthUser(profile: UserProfile | {
  id: number
  email: string
  role: string
  fullName?: string | null
  createdAt?: string
  passwordEnabled?: boolean
  linkedProviders?: string[]
}): AuthUser {
  return {
    id: profile.id,
    email: profile.email,
    role: profile.role,
    fullName: profile.fullName,
    createdAt: profile.createdAt,
    passwordEnabled: profile.passwordEnabled ?? false,
    linkedProviders: profile.linkedProviders ?? [],
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isBootstrapping, setIsBootstrapping] = useState(true)

  const logout = useCallback(async () => {
    try {
      await logoutRequest()
    } catch {
      // clear local state anyway
    } finally {
      clearStoredToken()
      setUser(null)
    }
  }, [])

  const refreshProfile = useCallback(async () => {
    const profile = await fetchMe()
    setUser(toAuthUser(profile))
  }, [])

  useEffect(() => {
    let cancelled = false

    async function bootstrap() {
      clearStoredToken()
      await warmCsrf().catch(() => null)

      if (window.location.pathname.startsWith('/oauth2/redirect')) {
        if (!cancelled) {
          setIsBootstrapping(false)
        }
        return
      }

      try {
        const profile = await fetchMe()
        if (!cancelled) {
          setUser(toAuthUser(profile))
        }
      } catch (error) {
        if (!cancelled) {
          setUser(null)
          if (!(error instanceof ApiError && (error.status === 401 || error.status === 403))) {
            // network error: stay logged out
          }
        }
      } finally {
        if (!cancelled) {
          setIsBootstrapping(false)
        }
      }
    }

    void bootstrap()

    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(async (email: string, password: string, rememberMe = false) => {
    await loginRequest({ email, password, rememberMe })
    clearStoredToken()
    await refreshProfile()
  }, [refreshProfile])

  const register = useCallback(async (email: string, password: string) => {
    await registerRequest({ email, password })
    clearStoredToken()
    setUser(null)
  }, [])

  const completeOAuth = useCallback(async (code: string) => {
    clearStoredToken()
    await exchangeOAuthCode(code)
    await refreshProfile()
  }, [refreshProfile])

  const unlinkOAuthProvider = useCallback(async (provider: string) => {
    const profile = await unlinkOAuthRequest(provider)
    setUser(toAuthUser(profile))
  }, [])

  const value = useMemo<AuthContextValue>(() => ({
    user,
    isAuthenticated: Boolean(user),
    isBootstrapping,
    isAuthLoading: isBootstrapping,
    login,
    register,
    completeOAuth,
    refreshProfile,
    unlinkOAuthProvider,
    logout,
  }), [user, isBootstrapping, login, register, completeOAuth, refreshProfile, unlinkOAuthProvider, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
