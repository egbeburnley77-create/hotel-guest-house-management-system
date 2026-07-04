import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react"
import type { Session } from "@supabase/supabase-js"
import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import type { Profile, UserRole } from "@/lib/types"

const BACKEND_ERR =
  "Can't reach the backend. Add your Supabase URL and anon key to a .env file (see .env.example) and restart the dev server."

interface AuthContextValue {
  session: Session | null
  profile: Profile | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signUp: (
    name: string,
    email: string,
    password: string,
    role: UserRole,
  ) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<{ error: string | null }>
  updatePassword: (password: string) => Promise<{ error: string | null }>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  async function loadProfile(userId: string) {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single()
    setProfile((data as Profile) ?? null)
  }

  useEffect(() => {
    let active = true

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!active) return
        setSession(data.session)
        if (data.session?.user) await loadProfile(data.session.user.id)
      })
      .catch(() => {
        // Backend unreachable / not configured — fall through to login.
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    const { data: sub } = supabase.auth.onAuthStateChange(
      async (_event, newSession) => {
        setSession(newSession)
        if (newSession?.user) {
          await loadProfile(newSession.user.id)
        } else {
          setProfile(null)
        }
      },
    )

    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [])

  async function signIn(email: string, password: string) {
    if (!isSupabaseConfigured) return { error: BACKEND_ERR }
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })
      return { error: error?.message ?? null }
    } catch {
      return { error: BACKEND_ERR }
    }
  }

  async function signUp(
    name: string,
    email: string,
    password: string,
    role: UserRole,
  ) {
    if (!isSupabaseConfigured) return { error: BACKEND_ERR }
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name, role } },
      })
      return { error: error?.message ?? null }
    } catch {
      return { error: BACKEND_ERR }
    }
  }

  async function signOut() {
    await supabase.auth.signOut()
    setProfile(null)
    setSession(null)
  }

  // Sends a password-reset email. The link returns the user to /reset-password
  // with a temporary recovery session, where updatePassword() sets a new one.
  async function resetPassword(email: string) {
    if (!isSupabaseConfigured) return { error: BACKEND_ERR }
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      })
      return { error: error?.message ?? null }
    } catch {
      return { error: BACKEND_ERR }
    }
  }

  async function updatePassword(password: string) {
    if (!isSupabaseConfigured) return { error: BACKEND_ERR }
    try {
      const { error } = await supabase.auth.updateUser({ password })
      return { error: error?.message ?? null }
    } catch {
      return { error: BACKEND_ERR }
    }
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        loading,
        signIn,
        signUp,
        signOut,
        resetPassword,
        updatePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}
