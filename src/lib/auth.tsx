'use client'
import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { useRouter, usePathname } from 'next/navigation'

export type Role = 'admin' | 'manager' | 'agent' | 'auditor'

export interface User {
  id: string
  email: string
  name: string
  role: Role
  avatar_initials: string
  orgIds: string[]
}

interface Session {
  user: User
  token: string
  createdAt: string
}

interface AuthContextValue {
  session: Session | null
  loading: boolean
  login: (email: string, password: string) => Promise<User>
  signup: (data: { name: string; email: string; orgName: string }) => Promise<User>
  logout: () => void
  hasRole: (...roles: Role[]) => boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)
const SESSION_KEY = 'lr_session'

// Hardcoded demo users — password = "demo" for all
export const DEMO_USERS: User[] = [
  {
    id: 'usr_admin_001',
    email: 'admin@demo.bank',
    name: 'Faiz Aslam',
    role: 'admin',
    avatar_initials: 'FA',
    orgIds: ['org_demo_nbfc', 'org_faiz_finance'],
  },
  {
    id: 'usr_agent_001',
    email: 'agent@demo.bank',
    name: 'Priya Sharma',
    role: 'agent',
    avatar_initials: 'PS',
    orgIds: ['org_demo_nbfc'],
  },
  {
    id: 'usr_auditor_001',
    email: 'auditor@demo.bank',
    name: 'Rajesh Auditor',
    role: 'auditor',
    avatar_initials: 'RA',
    orgIds: ['org_demo_nbfc', 'org_faiz_finance'],
  },
  {
    id: 'usr_manager_001',
    email: 'manager@demo.bank',
    name: 'Anita Singh',
    role: 'manager',
    avatar_initials: 'AS',
    orgIds: ['org_demo_nbfc'],
  },
]

export function getStoredSession(): Session | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(SESSION_KEY)
    return raw ? (JSON.parse(raw) as Session) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setSession(getStoredSession())
    setLoading(false)
  }, [])

  const login = async (email: string, password: string): Promise<User> => {
    await new Promise(r => setTimeout(r, 350))
    const user = DEMO_USERS.find(u => u.email.toLowerCase() === email.toLowerCase())
    if (!user) throw new Error('No account found with that email. Try admin@demo.bank')
    if (password !== 'demo') throw new Error('Incorrect password. Use "demo" for the demo accounts.')
    const sess: Session = { user, token: `tok_${user.id}_${Date.now()}`, createdAt: new Date().toISOString() }
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(sess))
    setSession(sess)
    return user
  }

  const signup = async ({ name, email, orgName }: { name: string; email: string; orgName: string }): Promise<User> => {
    await new Promise(r => setTimeout(r, 400))
    const newOrgId = `org_${email.split('@')[0].replace(/[^a-z0-9]/gi, '').toLowerCase()}_${Date.now().toString(36).slice(-4)}`
    const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(s => s[0].toUpperCase()).join('') || 'U'
    const user: User = {
      id: `usr_new_${Date.now().toString(36)}`,
      email,
      name,
      role: 'admin',
      avatar_initials: initials,
      orgIds: [newOrgId],
    }

    // Persist new org so OrgProvider picks it up
    try {
      const rawOrgs = window.localStorage.getItem('lr_user_orgs')
      const userOrgs: Record<string, { id: string; name: string; onboarded: boolean }[]> = rawOrgs ? JSON.parse(rawOrgs) : {}
      userOrgs[user.id] = [{ id: newOrgId, name: orgName, onboarded: false }]
      window.localStorage.setItem('lr_user_orgs', JSON.stringify(userOrgs))
      window.localStorage.setItem('lr_current_org', newOrgId)
    } catch {}

    const sess: Session = { user, token: `tok_${user.id}_${Date.now()}`, createdAt: new Date().toISOString() }
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(sess))
    setSession(sess)
    return user
  }

  const logout = () => {
    window.localStorage.removeItem(SESSION_KEY)
    window.localStorage.removeItem('lr_current_org')
    setSession(null)
  }

  const hasRole = (...roles: Role[]) => !!session && roles.includes(session.user.role)

  return (
    <AuthContext.Provider value={{ session, loading, login, signup, logout, hasRole }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

const PUBLIC_PATHS = ['/login', '/signup']

export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (loading) return
    if (!session && !PUBLIC_PATHS.includes(pathname)) {
      router.replace('/login')
    }
  }, [session, loading, router, pathname])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg)]">
        <div className="w-10 h-10 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!session) return null
  return <>{children}</>
}

export function RequireRole({ roles, children, fallback }: { roles: Role[]; children: ReactNode; fallback?: ReactNode }) {
  const { session } = useAuth()
  if (!session || !roles.includes(session.user.role)) {
    return fallback ? <>{fallback}</> : (
      <div className="p-10 text-center">
        <p className="text-sm text-slate-500 dark:text-slate-400">You don&apos;t have permission to view this page.</p>
      </div>
    )
  }
  return <>{children}</>
}
