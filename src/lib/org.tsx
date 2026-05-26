'use client'
import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react'
import { useAuth } from './auth'

export interface Org {
  id: string
  name: string
  logo_url?: string
  default_language: string
  timezone: string
  onboarded: boolean
  plan: 'starter' | 'growth' | 'enterprise'
  createdAt: string
}

interface OrgContextValue {
  currentOrg: Org | null
  orgs: Org[]
  switchOrg: (id: string) => void
  updateCurrentOrg: (patch: Partial<Org>) => void
  loading: boolean
}

const OrgContext = createContext<OrgContextValue | null>(null)
const CURRENT_ORG_KEY = 'lr_current_org'
const USER_ORGS_KEY = 'lr_user_orgs'

// Seed orgs for demo users
const SEED_ORGS: Org[] = [
  {
    id: 'org_demo_nbfc',
    name: 'Demo NBFC',
    default_language: 'hi-IN',
    timezone: 'Asia/Kolkata',
    onboarded: true,
    plan: 'growth',
    createdAt: '2025-01-15T00:00:00Z',
  },
  {
    id: 'org_faiz_finance',
    name: 'Faiz Finance Ltd',
    default_language: 'en-IN',
    timezone: 'Asia/Kolkata',
    onboarded: true,
    plan: 'enterprise',
    createdAt: '2025-02-01T00:00:00Z',
  },
]

function loadAllOrgs(userId: string): Org[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(USER_ORGS_KEY)
    const userOrgs: Record<string, Partial<Org>[]> = raw ? JSON.parse(raw) : {}
    const custom = (userOrgs[userId] || []).map(o => ({
      id: o.id!,
      name: o.name || 'Untitled Org',
      default_language: o.default_language || 'hi-IN',
      timezone: o.timezone || 'Asia/Kolkata',
      onboarded: o.onboarded ?? false,
      plan: (o.plan as Org['plan']) || 'starter',
      createdAt: o.createdAt || new Date().toISOString(),
      logo_url: o.logo_url,
    }))
    return custom
  } catch {
    return []
  }
}

function persistOrg(userId: string, org: Org) {
  if (typeof window === 'undefined') return
  try {
    const raw = window.localStorage.getItem(USER_ORGS_KEY)
    const userOrgs: Record<string, Partial<Org>[]> = raw ? JSON.parse(raw) : {}
    const list = userOrgs[userId] || []
    const idx = list.findIndex(o => o.id === org.id)
    if (idx >= 0) list[idx] = org
    else list.push(org)
    userOrgs[userId] = list
    window.localStorage.setItem(USER_ORGS_KEY, JSON.stringify(userOrgs))
  } catch {}
}

export function OrgProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth()
  const [orgs, setOrgs] = useState<Org[]>([])
  const [currentOrgId, setCurrentOrgId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!session) {
      setOrgs([])
      setCurrentOrgId(null)
      setLoading(false)
      return
    }

    // Pull seed orgs the user belongs to + any custom-created orgs
    const seeded = SEED_ORGS.filter(o => session.user.orgIds.includes(o.id))
    const custom = loadAllOrgs(session.user.id).filter(o => session.user.orgIds.includes(o.id))
    const combined = [...seeded, ...custom.filter(c => !seeded.some(s => s.id === c.id))]

    setOrgs(combined)

    const stored = typeof window !== 'undefined' ? window.localStorage.getItem(CURRENT_ORG_KEY) : null
    const next = combined.find(o => o.id === stored)?.id || combined[0]?.id || null
    setCurrentOrgId(next)
    if (next && typeof window !== 'undefined') window.localStorage.setItem(CURRENT_ORG_KEY, next)
    setLoading(false)
  }, [session])

  const switchOrg = useCallback((id: string) => {
    setCurrentOrgId(id)
    if (typeof window !== 'undefined') window.localStorage.setItem(CURRENT_ORG_KEY, id)
  }, [])

  const updateCurrentOrg = useCallback((patch: Partial<Org>) => {
    if (!currentOrgId || !session) return
    setOrgs(prev => {
      const updated = prev.map(o => o.id === currentOrgId ? { ...o, ...patch } : o)
      const target = updated.find(o => o.id === currentOrgId)
      if (target) persistOrg(session.user.id, target)
      return updated
    })
  }, [currentOrgId, session])

  const currentOrg = orgs.find(o => o.id === currentOrgId) || null

  return (
    <OrgContext.Provider value={{ currentOrg, orgs, switchOrg, updateCurrentOrg, loading }}>
      {children}
    </OrgContext.Provider>
  )
}

export function useOrg() {
  const ctx = useContext(OrgContext)
  if (!ctx) throw new Error('useOrg must be used inside OrgProvider')
  return ctx
}

export function getCurrentOrgId(): string | null {
  if (typeof window === 'undefined') return null
  return window.localStorage.getItem(CURRENT_ORG_KEY)
}
