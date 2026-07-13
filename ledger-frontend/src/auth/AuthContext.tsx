import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { AUTH_EXPIRED_EVENT, authStorage } from '../api/client'

interface AuthContextValue {
  email: string | null
  signIn: (token: string, email: string) => void
  signOut: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [email, setEmail] = useState<string | null>(() => authStorage.email)
  const queryClient = useQueryClient()

  const signIn = useCallback(
    (token: string, userEmail: string) => {
      authStorage.save(token, userEmail)
      queryClient.clear() // never show another account's cached tasks
      setEmail(userEmail)
    },
    [queryClient],
  )

  const signOut = useCallback(() => {
    authStorage.clear()
    queryClient.clear()
    setEmail(null)
  }, [queryClient])

  // The API layer fires this when a stored token is rejected (e.g. expired)
  useEffect(() => {
    window.addEventListener(AUTH_EXPIRED_EVENT, signOut)
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, signOut)
  }, [signOut])

  return <AuthContext.Provider value={{ email, signIn, signOut }}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}
