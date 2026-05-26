'use client'
import { Sun, Moon, Menu, Bell, X, Building2, Check, ChevronDown, LogOut, Search, UserCircle2, Shield, FileSearch, IndianRupee, Megaphone, AlertCircle, Phone } from 'lucide-react'
import { usePathname, useRouter } from 'next/navigation'
import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useAuth } from '@/lib/auth'
import { useOrg } from '@/lib/org'
import { useNotifications, type NotificationKind } from '@/lib/notifications'
import { cn } from '@/lib/utils'

const titles: Record<string, string> = {
  '/':              'Overview',
  '/customers':     'Customers',
  '/calls':         'Calls',
  '/analytics':     'Analytics',
  '/support':       'Support',
  '/settings':      'Settings',
  '/agents':        'AI Agents',
  '/compliance':    'Compliance',
  '/audit':         'Audit Log',
  '/payments':      'Payments',
  '/campaigns':     'Campaigns',
  '/risk':          'Risk',
  '/reports':       'Reports',
  '/notifications': 'Notifications',
}

const KIND_ICON: Record<NotificationKind, typeof Bell> = {
  call: Phone, payment: IndianRupee, compliance: Shield, campaign: Megaphone, system: AlertCircle,
}

function timeAgo(d: string): string {
  const diff = Math.floor((Date.now() - new Date(d).getTime()) / 1000)
  if (diff < 60) return `${diff}s`
  if (diff < 3600) return `${Math.floor(diff / 60)}m`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`
  return `${Math.floor(diff / 86400)}d`
}

export default function Topbar({
  dark, onToggleTheme, onToggleSidebar
}: { dark: boolean; onToggleTheme: () => void; onToggleSidebar: () => void }) {
  const path = usePathname()
  const router = useRouter()
  const { session, logout } = useAuth()
  const { currentOrg, orgs, switchOrg } = useOrg()
  const { items, unreadCount, markAllRead } = useNotifications()
  const title = Object.entries(titles).find(([k]) => path === k || (k !== '/' && path.startsWith(k)))?.[1] || 'Overview'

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

  const openBell = () => setBellOpen(o => { if (!o) markAllRead(); return !o })

  const onLogout = () => { logout(); router.replace('/login') }

  const isMac = typeof navigator !== 'undefined' && navigator.platform.toLowerCase().includes('mac')

  return (
    <header className="h-14 flex items-center justify-between px-5 bg-background border-b border-border sticky top-0 z-10">
      <div className="flex items-center gap-3">
        <button onClick={onToggleSidebar} className="p-1.5 rounded-md hover:bg-accent text-muted-foreground">
          <Menu size={16} />
        </button>
        <h1 className="text-sm font-medium text-foreground">{title}</h1>
      </div>

      <div className="flex items-center gap-1">
        {/* Cmd-K */}
        <button
          onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }))}
          className="hidden md:flex items-center gap-2 h-8 px-2.5 rounded-md border border-border bg-background hover:bg-accent transition-colors text-xs text-muted-foreground"
        >
          <Search size={12} />
          <span>Search</span>
          <kbd className="font-mono text-[10px] px-1 rounded bg-muted text-muted-foreground">{isMac ? '⌘K' : '^K'}</kbd>
        </button>

        {/* Org switcher */}
        {currentOrg && orgs.length > 0 && (
          <div className="relative" ref={orgRef}>
            <button
              onClick={() => setOrgOpen(o => !o)}
              className="flex items-center gap-1.5 h-8 px-2.5 rounded-md hover:bg-accent transition-colors text-xs"
            >
              <Building2 size={12} className="text-muted-foreground" />
              <span className="hidden sm:inline font-medium text-foreground max-w-[140px] truncate">{currentOrg.name}</span>
              <ChevronDown size={11} className="text-muted-foreground" />
            </button>

            {orgOpen && (
              <div className="absolute right-0 top-10 w-60 bg-popover text-popover-foreground rounded-md border border-border shadow-md overflow-hidden z-50">
                <div className="px-3 py-2 border-b border-border">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Organizations</p>
                </div>
                <div className="py-1 max-h-72 overflow-y-auto">
                  {orgs.map(o => (
                    <button
                      key={o.id}
                      onClick={() => { switchOrg(o.id); setOrgOpen(false); router.refresh() }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-accent text-left"
                    >
                      <div className="w-6 h-6 rounded-sm bg-secondary text-secondary-foreground flex items-center justify-center text-[11px] font-semibold">
                        {o.name[0]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-foreground truncate">{o.name}</p>
                        <p className="text-[10px] text-muted-foreground uppercase tracking-wide">{o.plan}</p>
                      </div>
                      {currentOrg.id === o.id && <Check size={13} className="text-foreground" />}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Theme */}
        <button onClick={onToggleTheme} className="p-1.5 rounded-md hover:bg-accent text-muted-foreground">
          {dark ? <Sun size={14} /> : <Moon size={14} />}
        </button>

        {/* Notifications */}
        <div className="relative" ref={bellRef}>
          <button onClick={openBell} className="relative p-1.5 rounded-md hover:bg-accent text-muted-foreground">
            <Bell size={14} />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[14px] h-3.5 bg-foreground text-background rounded-full text-[9px] font-bold flex items-center justify-center px-0.5">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {bellOpen && (
            <div className="absolute right-0 top-10 w-80 bg-popover text-popover-foreground rounded-md border border-border shadow-md overflow-hidden z-50">
              <div className="flex items-center justify-between px-3 py-2 border-b border-border">
                <p className="text-xs font-medium text-foreground">Notifications</p>
                <button onClick={() => setBellOpen(false)} className="p-1 rounded hover:bg-accent">
                  <X size={11} className="text-muted-foreground" />
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto">
                {items.length === 0 ? (
                  <div className="px-4 py-8 text-center text-muted-foreground text-xs">
                    <Bell size={20} className="mx-auto mb-2 opacity-30" />
                    Nothing here yet
                  </div>
                ) : items.slice(0, 8).map(n => {
                  const Icon = KIND_ICON[n.kind]
                  return (
                    <Link key={n.id} href={n.link || '/notifications'} onClick={() => setBellOpen(false)} className="flex items-start gap-2.5 px-3 py-2.5 hover:bg-accent border-b border-border last:border-0">
                      <div className="w-6 h-6 rounded-sm bg-muted flex items-center justify-center shrink-0">
                        <Icon size={11} className="text-muted-foreground" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-foreground">{n.title}</p>
                        {n.body && <p className="text-[11px] text-muted-foreground mt-0.5">{n.body}</p>}
                        <p className="text-[10px] text-muted-foreground mt-1">{timeAgo(n.createdAt)} ago</p>
                      </div>
                    </Link>
                  )
                })}
              </div>
              <div className="px-3 py-2 border-t border-border">
                <Link href="/notifications" onClick={() => setBellOpen(false)} className="text-xs font-medium text-foreground hover:underline">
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
              className="flex items-center gap-1.5 h-8 pl-1 pr-2 rounded-md hover:bg-accent ml-1"
            >
              <div className="w-6 h-6 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center text-[10px] font-semibold">
                {session.user.avatar_initials}
              </div>
              <ChevronDown size={11} className="text-muted-foreground hidden md:block" />
            </button>

            {userOpen && (
              <div className="absolute right-0 top-10 w-56 bg-popover text-popover-foreground rounded-md border border-border shadow-md overflow-hidden z-50">
                <div className="px-3 py-2.5 border-b border-border">
                  <p className="text-xs font-medium text-foreground">{session.user.name}</p>
                  <p className="text-[11px] text-muted-foreground truncate">{session.user.email}</p>
                  <span className="badge mt-2 text-[10px] uppercase tracking-wide">
                    {session.user.role}
                  </span>
                </div>
                <div className="py-1">
                  <Link href="/settings" onClick={() => setUserOpen(false)} className="flex items-center gap-2 px-3 py-1.5 text-xs text-foreground hover:bg-accent">
                    <UserCircle2 size={12} /> Account settings
                  </Link>
                  <Link href="/audit" onClick={() => setUserOpen(false)} className="flex items-center gap-2 px-3 py-1.5 text-xs text-foreground hover:bg-accent">
                    <FileSearch size={12} /> Audit log
                  </Link>
                </div>
                <div className="border-t border-border py-1">
                  <button onClick={onLogout} className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-destructive hover:bg-destructive/10">
                    <LogOut size={12} /> Sign out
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
