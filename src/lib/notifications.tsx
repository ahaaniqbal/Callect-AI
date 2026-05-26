'use client'
import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react'
import { useOrg } from './org'
import { read, write, uid } from './mocks/db'

export type NotificationKind = 'call' | 'payment' | 'compliance' | 'campaign' | 'system'

export interface Notification {
  id: string
  kind: NotificationKind
  title: string
  body?: string
  link?: string
  read: boolean
  createdAt: string
}

interface NotificationContextValue {
  items: Notification[]
  unreadCount: number
  push: (n: Omit<Notification, 'id' | 'createdAt' | 'read'>) => void
  markRead: (id: string) => void
  markAllRead: () => void
  clear: () => void
}

const NotificationContext = createContext<NotificationContextValue | null>(null)
const NAME = 'notifications'

const SEEDS: Omit<Notification, 'id' | 'createdAt' | 'read'>[] = [
  { kind: 'call', title: 'Call escalated to human', body: 'Rajesh K. requested human agent', link: '/calls' },
  { kind: 'payment', title: 'Payment received', body: '₹12,500 from Sunita Patel', link: '/payments/promises' },
  { kind: 'compliance', title: 'DNC list updated', body: '3 numbers added by Audit role', link: '/compliance/dnc' },
  { kind: 'campaign', title: 'Campaign "30 DPD Hindi" started', body: 'Calling 145 borrowers today', link: '/campaigns' },
]

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { currentOrg } = useOrg()
  const [items, setItems] = useState<Notification[]>([])

  // Load on org change
  useEffect(() => {
    if (!currentOrg) {
      setItems([])
      return
    }
    const seeded = SEEDS.map((s, i) => ({
      ...s,
      id: `seed_${currentOrg.id}_${i}`,
      read: i > 1,
      createdAt: new Date(Date.now() - (i + 1) * 1000 * 60 * 17).toISOString(),
    }))
    const loaded = read<Notification[]>(currentOrg.id, NAME, seeded)
    setItems(loaded)
  }, [currentOrg])

  const push = useCallback((n: Omit<Notification, 'id' | 'createdAt' | 'read'>) => {
    if (!currentOrg) return
    setItems(prev => {
      const next = [{ ...n, id: uid('ntf'), read: false, createdAt: new Date().toISOString() }, ...prev]
      write(currentOrg.id, NAME, next)
      return next
    })
  }, [currentOrg])

  const markRead = useCallback((id: string) => {
    if (!currentOrg) return
    setItems(prev => {
      const next = prev.map(n => n.id === id ? { ...n, read: true } : n)
      write(currentOrg.id, NAME, next)
      return next
    })
  }, [currentOrg])

  const markAllRead = useCallback(() => {
    if (!currentOrg) return
    setItems(prev => {
      const next = prev.map(n => ({ ...n, read: true }))
      write(currentOrg.id, NAME, next)
      return next
    })
  }, [currentOrg])

  const clear = useCallback(() => {
    if (!currentOrg) return
    write(currentOrg.id, NAME, [])
    setItems([])
  }, [currentOrg])

  return (
    <NotificationContext.Provider value={{
      items,
      unreadCount: items.filter(i => !i.read).length,
      push,
      markRead,
      markAllRead,
      clear,
    }}>
      {children}
    </NotificationContext.Provider>
  )
}

export function useNotifications() {
  const ctx = useContext(NotificationContext)
  if (!ctx) throw new Error('useNotifications must be used inside NotificationProvider')
  return ctx
}
