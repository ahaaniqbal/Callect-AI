'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { useAuth, type Role } from '@/lib/auth'
import { useOrg } from '@/lib/org'

import {
  LayoutDashboard, Users, PhoneCall, BarChart3,
  HeadphonesIcon, X, Settings, ChevronsLeft, ChevronsRight,
  ShieldCheck, FileSearch, Megaphone, IndianRupee,
  FileText, Activity, Bot,
} from 'lucide-react'

type NavItem = { href: string; label: string; icon: typeof LayoutDashboard; roles?: Role[] }
type NavGroup = { label: string; items: NavItem[] }

const GROUPS: NavGroup[] = [
  { label: 'Main', items: [
    { href: '/',           label: 'Dashboard', icon: LayoutDashboard },
    { href: '/customers',  label: 'Customers', icon: Users, roles: ['admin','manager','agent'] },
    { href: '/calls',      label: 'Calls',     icon: PhoneCall, roles: ['admin','manager','agent'] },
  ]},
  { label: 'Recovery', items: [
    { href: '/agents',     label: 'AI Agents', icon: Bot, roles: ['admin','manager','agent'] },
    { href: '/campaigns',  label: 'Campaigns', icon: Megaphone, roles: ['admin','manager'] },
    { href: '/payments',   label: 'Payments',  icon: IndianRupee, roles: ['admin','manager','agent'] },
  ]},
  { label: 'Governance', items: [
    { href: '/compliance', label: 'Compliance', icon: ShieldCheck },
    { href: '/audit',      label: 'Audit Log',  icon: FileSearch },
  ]},
  { label: 'Insights', items: [
    { href: '/analytics',  label: 'Analytics',    icon: BarChart3 },
    { href: '/risk',       label: 'Risk Scoring', icon: Activity, roles: ['admin','manager','auditor'] },
    { href: '/reports',    label: 'Reports',      icon: FileText },
  ]},
  { label: 'Account', items: [
    { href: '/settings',   label: 'Settings', icon: Settings, roles: ['admin','manager'] },
    { href: '/support',    label: 'Support',  icon: HeadphonesIcon },
  ]},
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
      {open && <div className="fixed inset-0 bg-black/40 z-20 lg:hidden" onClick={onClose} />}

      <aside className={cn(
        'fixed left-0 top-0 h-full w-[248px] z-30 flex flex-col',
        'bg-bg-white-0 border-r border-stroke-soft-200',
        'transition-transform duration-200',
        open ? 'translate-x-0' : '-translate-x-full'
      )}>
        {/* Brand */}
        <div className="flex items-center justify-between px-5 h-16 border-b border-stroke-soft-200">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-primary-base flex items-center justify-center shadow-button">
              <span className="text-white text-[11px] font-bold tracking-tight">LR</span>
            </div>
            <p className="text-[15px] font-medium text-text-strong-950 tracking-tight">LoanRecovery</p>
          </div>
          <button onClick={onClose} className="lg:hidden p-1 rounded-md hover:bg-bg-weak-50 text-text-soft-400">
            <X size={14} />
          </button>
        </div>

        {/* Org chip */}
        {currentOrg && (
          <div className="px-3 pt-3 pb-2">
            <button className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg border border-stroke-soft-200 bg-bg-white-0 hover:bg-bg-weak-50 transition-colors">
              <div className="w-7 h-7 rounded-md bg-primary-lighter text-primary-darker flex items-center justify-center text-[12px] font-semibold">
                {currentOrg.name[0]}
              </div>
              <div className="flex-1 min-w-0 text-left">
                <p className="text-[13px] font-medium text-text-strong-950 truncate leading-tight">{currentOrg.name}</p>
                <p className="text-[10px] text-text-soft-400 uppercase tracking-wider mt-0.5">{currentOrg.plan} plan</p>
              </div>
              <ChevronsRight size={13} className="text-text-soft-400" />
            </button>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 px-3 py-2 overflow-y-auto">
          {visibleGroups.map(group => (
            <div key={group.label} className="mb-4">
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
                        'flex items-center gap-2.5 px-2 py-2 rounded-lg text-[13px] transition-colors',
                        active
                          ? 'bg-primary-lighter text-primary-darker font-medium'
                          : 'text-text-sub-600 hover:bg-bg-weak-50 hover:text-text-strong-950'
                      )}>
                      <Icon size={16} strokeWidth={1.75} className={active ? 'text-primary-base' : ''} />
                      <span className="flex-1">{label}</span>
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-stroke-soft-200 flex items-center justify-between">
          <p className="text-[10px] text-text-soft-400 tracking-wide font-mono">v2.0</p>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-success-base" />
            <p className="text-[10px] text-text-sub-600 font-medium">All systems normal</p>
          </div>
        </div>
      </aside>
    </>
  )
}
