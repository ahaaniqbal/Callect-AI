'use client'
import { Sun, Moon, Menu, Bell, RefreshCw, Phone, X, Building2, Check, ChevronDown, LogOut, Search, UserCircle2, Shield, FileSearch, IndianRupee, Megaphone, AlertCircle } from 'lucide-react'
import { usePathname, useRouter } from 'next/navigation'
import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useAuth } from '@/lib/auth'
import { useOrg } from '@/lib/org'
import { useNotifications, type NotificationKind } from '@/lib/notifications'
import { cn } from '@/lib/utils'

const titles: Record<string, string> = {
  '/':           'Dashboard',
  '/customers':  'Customers',
  '/calls':      'Call Logs',
  '/analytics':  'Analytics',
  '/support':    'Support',
  '/settings':   'Settings',
  '/agents':     'AI Agent Gallery',
  '/compliance': 'Compliance',
  '/audit':      'Audit Log',
  '/payments':   'Payments',
  '/campaigns':  'Campaigns',
  '/risk':       'Risk Scoring',
  '/reports':    'Reports',
  '/notifications': 'Notifications',
}

const KIND_ICON: Record<NotificationKind, typeof Bell> = {
  call: Phone,
  payment: IndianRupee,
  compliance: Shield,
  campaign: Megaphone,
  system: AlertCircle,
}

function timeAgo(dateStr: string): string {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000)
  if (diff < 60) return `${diff}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

export default function Topbar({
  dark, onToggleTheme, onToggleSidebar
}: {
  dark: boolean
  onToggleTheme: () => void
  onToggleSidebar: () => void
}) {
  const path = usePathname()
  const router = useRouter()
  const { session, logout } = useAuth()
  const { currentOrg, orgs, switchOrg } = useOrg()
  const { items, unreadCount, markAllRead } = useNotifications()
  const title = Object.entries(titles).find(([k]) => path === k || (k !== '/' && path.startsWith(k)))?.[1] || 'Dashboard'

  const [bellOpen, setBellOpen] = useState(false)
  const [orgOpen, setOrgOpen] = useState(false)
  const [userOpen, setUserOpen] = useState(false)
  const bellRef = useRef<HTMLDivElement>(null)
  const orgRef = useRef<HTMLDivElement>(null)
  const userRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) setBellOpen(false)
      if (orgRef.current && !orgRef.current.contains(e.target as Node)) setOrgOpen(false)
      if (userRef.current && !userRef.current.contains(e.target as Node)) setUserOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const openBell = () => {
    setBellOpen(o => {
      if (!o) markAllRead()
      return !o
    })
  }

  const onLogout = () => {
    logout()
    router.replace('/login')
  }

  const isMac = typeof navigator !== 'undefined' && navigator.platform.toLowerCase().includes('mac')

  return (
    <header className="h-16 flex items-center justify-between px-6 bg-white dark:bg-gray-950 border-b border-slate-100 dark:border-slate-800 sticky top-0 z-10">
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <Menu size={18} className="text-slate-500 dark:text-slate-400" />
        </button>
        <h1 className="font-display font-bold text-lg text-slate-900 dark:text-white">{title}</h1>
      </div>

      <div className="flex items-center gap-2">
        {/* Cmd-K hint */}
        <button
          onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }))}
          className="hidden md:flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-xs text-slate-500"
        >
          <Search size={13} />
          <span>Search…</span>
          <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">{isMac ? '⌘K' : 'Ctrl K'}</kbd>
        </button>

        {/* Org switcher */}
        {currentOrg && orgs.length > 0 && (
          <div className="relative" ref={orgRef}>
            <button
              onClick={() => setOrgOpen(o => !o)}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Building2 size={14} className="text-slate-400" />
              <span className="hidden sm:inline text-sm font-medium text-slate-700 dark:text-slate-300 max-w-[140px] truncate">{currentOrg.name}</span>
              <ChevronDown size={13} className="text-slate-400" />
            </button>

            {orgOpen && (
              <div className="absolute right-0 top-12 w-64 bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-800 overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Organizations</p>
                </div>
                <div className="max-h-72 overflow-y-auto py-1">
                  {orgs.map(o => (
                    <button
                      key={o.id}
                      onClick={() => { switchOrg(o.id); setOrgOpen(false); router.refresh() }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 text-left"
                    >
                      <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white text-xs font-bold">
                        {o.name[0]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{o.name}</p>
                        <p className="text-[10px] text-slate-400 uppercase tracking-wide">{o.plan} plan</p>
                      </div>
                      {currentOrg.id === o.id && <Check size={14} className="text-brand-500" />}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Theme toggle */}
        <button
          onClick={onToggleTheme}
          className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-slate-600 dark:text-slate-300"
        >
          {dark ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        {/* Notifications */}
        <div className="relative" ref={bellRef}>
          <button
            onClick={openBell}
            className="relative p-2 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Bell size={15} className="text-slate-500 dark:text-slate-300" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 bg-rose-500 rounded-full text-white text-[9px] font-bold flex items-center justify-center px-0.5">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {bellOpen && (
            <div className="absolute right-0 top-12 w-80 bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-800 overflow-hidden z-50">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                <p className="text-sm font-semibold text-slate-800 dark:text-white">Notifications</p>
                <button onClick={() => setBellOpen(false)} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                  <X size={13} className="text-slate-400" />
                </button>
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-50 dark:divide-slate-800/60">
                {items.length === 0 ? (
                  <div className="px-4 py-8 text-center text-slate-400 text-sm">
                    <Bell size={24} className="mx-auto mb-2 opacity-30" />
                    No notifications yet
                  </div>
                ) : items.slice(0, 8).map(n => {
                  const Icon = KIND_ICON[n.kind]
                  return (
                    <Link
                      key={n.id}
                      href={n.link || '/notifications'}
                      onClick={() => setBellOpen(false)}
                      className="flex items-start gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center shrink-0', !n.read ? 'bg-brand-100 dark:bg-brand-950' : 'bg-slate-100 dark:bg-slate-800')}>
                        <Icon size={13} className={!n.read ? 'text-brand-600' : 'text-slate-500'} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-800 dark:text-white">{n.title}</p>
                        {n.body && <p className="text-xs text-slate-400 mt-0.5">{n.body}</p>}
                        <p className="text-[10px] text-slate-400 mt-1">{timeAgo(n.createdAt)}</p>
                      </div>
                    </Link>
                  )
                })}
              </div>

              <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800">
                <Link
                  href="/notifications"
                  onClick={() => setBellOpen(false)}
                  className="block w-full text-xs text-brand-500 hover:text-brand-600 font-medium"
                >
                  View all →
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* User menu */}
        {session && (
          <div className="relative" ref={userRef}>
            <button
              onClick={() => setUserOpen(o => !o)}
              className="flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white text-xs font-bold">
                {session.user.avatar_initials}
              </div>
              <ChevronDown size={13} className="text-slate-400 hidden md:block" />
            </button>

            {userOpen && (
              <div className="absolute right-0 top-12 w-60 bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-800 overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{session.user.name}</p>
                  <p className="text-xs text-slate-400 truncate">{session.user.email}</p>
                  <span className="badge mt-2 bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 uppercase text-[10px] font-bold tracking-wider">
                    {session.user.role}
                  </span>
                </div>
                <div className="py-1">
                  <Link href="/settings" onClick={() => setUserOpen(false)} className="flex items-center gap-3 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <UserCircle2 size={14} /> Account settings
                  </Link>
                  <Link href="/audit" onClick={() => setUserOpen(false)} className="flex items-center gap-3 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <FileSearch size={14} /> View audit log
                  </Link>
                </div>
                <div className="border-t border-slate-100 dark:border-slate-800 py-1">
                  <button onClick={onLogout} className="w-full flex items-center gap-3 px-4 py-2 text-sm text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40">
                    <LogOut size={14} /> Log out
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  )
}
