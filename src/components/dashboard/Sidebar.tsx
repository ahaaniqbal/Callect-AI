'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { useAuth, type Role } from '@/lib/auth'
import { useOrg } from '@/lib/org'

import {
  LayoutDashboard, Users, PhoneCall, BarChart3,
  HeadphonesIcon, X, Settings,
  ShieldCheck, FileSearch, Megaphone, IndianRupee,
  FileText, Activity, Bot,
} from 'lucide-react'

type NavItem = {
  href: string
  label: string
  icon: typeof LayoutDashboard
  roles?: Role[]
}
type NavGroup = { label: string; items: NavItem[] }

const GROUPS: NavGroup[] = [
  {
    label: 'Main',
    items: [
      { href: '/',           label: 'Dashboard', icon: LayoutDashboard },
      { href: '/customers',  label: 'Customers', icon: Users, roles: ['admin', 'manager', 'agent'] },
      { href: '/calls',      label: 'Calls',     icon: PhoneCall, roles: ['admin', 'manager', 'agent'] },
    ],
  },
  {
    label: 'Recovery',
    items: [
      { href: '/agents',     label: 'AI Agents', icon: Bot, roles: ['admin', 'manager', 'agent'] },
      { href: '/campaigns',  label: 'Campaigns', icon: Megaphone, roles: ['admin', 'manager'] },
      { href: '/payments',   label: 'Payments',  icon: IndianRupee, roles: ['admin', 'manager', 'agent'] },
    ],
  },
  {
    label: 'Governance',
    items: [
      { href: '/compliance', label: 'Compliance', icon: ShieldCheck },
      { href: '/audit',      label: 'Audit Log',  icon: FileSearch },
    ],
  },
  {
    label: 'Insights',
    items: [
      { href: '/analytics',  label: 'Analytics',     icon: BarChart3 },
      { href: '/risk',       label: 'Risk Scoring',  icon: Activity, roles: ['admin', 'manager', 'auditor'] },
      { href: '/reports',    label: 'Reports',       icon: FileText },
    ],
  },
  {
    label: 'Account',
    items: [
      { href: '/settings',   label: 'Settings', icon: Settings, roles: ['admin', 'manager'] },
      { href: '/support',    label: 'Support',  icon: HeadphonesIcon },
    ],
  },
]

export default function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const path = usePathname()
  const { session } = useAuth()
  const { currentOrg } = useOrg()
  const role = session?.user.role

  const visibleGroups = GROUPS.map(g => ({
    ...g,
    items: g.items.filter(it => !it.roles || (role && it.roles.includes(role))),
  })).filter(g => g.items.length > 0)

  return (
    <>
      {open && (
        <div className="fixed inset-0 bg-black/40 z-20 lg:hidden" onClick={onClose} />
      )}

      <aside className={cn(
        'fixed left-0 top-0 h-full w-60 z-30 flex flex-col',
        'bg-background border-r border-border',
        'transition-transform duration-200',
        open ? 'translate-x-0' : '-translate-x-full'
      )}>
        {/* Brand */}
        <div className="flex items-center justify-between px-5 h-14 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-foreground flex items-center justify-center">
              <span className="text-background text-[10px] font-bold tracking-tight">LR</span>
            </div>
            <p className="font-medium text-sm text-foreground tracking-tight">LoanRecovery</p>
          </div>
          <button onClick={onClose} className="lg:hidden p-1 rounded-md hover:bg-accent text-muted-foreground">
            <X size={14} />
          </button>
        </div>

        {/* Org chip */}
        {currentOrg && (
          <div className="px-3 pt-3 pb-1">
            <div className="flex items-center gap-2 px-2.5 py-2 rounded-md border border-border bg-background">
              <div className="w-6 h-6 rounded-sm bg-secondary flex items-center justify-center text-[11px] font-semibold text-secondary-foreground">
                {currentOrg.name[0]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-foreground truncate">{currentOrg.name}</p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{currentOrg.plan}</p>
              </div>
            </div>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 px-3 py-3 overflow-y-auto">
          {visibleGroups.map(group => (
            <div key={group.label} className="mb-5">
              <p className="section-label px-2 mb-1.5">{group.label}</p>
              <div className="space-y-px">
                {group.items.map(({ href, label, icon: Icon }) => {
                  const active = path === href || (href !== '/' && path.startsWith(href))
                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => { if (typeof window !== 'undefined' && window.innerWidth < 1024) onClose() }}
                      className={cn(
                        'flex items-center gap-2.5 px-2 py-1.5 rounded-md text-sm transition-colors',
                        active
                          ? 'bg-accent text-accent-foreground font-medium'
                          : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
                      )}>
                      <Icon size={14} strokeWidth={1.75} />
                      <span className="flex-1">{label}</span>
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-border">
          <p className="text-[10px] text-muted-foreground tracking-wide">
            v2.0 · {new Date().getFullYear()}
          </p>
        </div>
      </aside>
    </>
  )
}
