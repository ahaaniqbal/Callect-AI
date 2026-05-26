'use client'
import { useState, useEffect, useRef, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { Search, X, Users, PhoneCall, Bot, Megaphone, FileText, ArrowRight } from 'lucide-react'
import { getCustomers, getCalls, Customer, Call } from '@/lib/api'
import { useOrg } from '@/lib/org'
import { cn } from '@/lib/utils'

interface Result {
  id: string
  label: string
  sub?: string
  type: 'customer' | 'call' | 'agent' | 'campaign' | 'page'
  href: string
}

const STATIC_PAGES: Result[] = [
  { id: 'p_dashboard', label: 'Dashboard', type: 'page', href: '/' },
  { id: 'p_customers', label: 'Customers', type: 'page', href: '/customers' },
  { id: 'p_calls', label: 'Call Logs', type: 'page', href: '/calls' },
  { id: 'p_agents', label: 'AI Agent Gallery', type: 'page', href: '/agents' },
  { id: 'p_campaigns', label: 'Campaigns', type: 'page', href: '/campaigns' },
  { id: 'p_payments_links', label: 'Payment Links', type: 'page', href: '/payments/links' },
  { id: 'p_payments_promises', label: 'Promise-to-pay Kanban', type: 'page', href: '/payments/promises' },
  { id: 'p_compliance', label: 'Compliance Dashboard', type: 'page', href: '/compliance' },
  { id: 'p_dnc', label: 'DNC Management', type: 'page', href: '/compliance/dnc' },
  { id: 'p_audit', label: 'Audit Log', type: 'page', href: '/audit' },
  { id: 'p_risk', label: 'Risk Scoring', type: 'page', href: '/risk' },
  { id: 'p_reports', label: 'Reports', type: 'page', href: '/reports' },
  { id: 'p_analytics', label: 'Analytics', type: 'page', href: '/analytics' },
  { id: 'p_settings', label: 'Settings', type: 'page', href: '/settings' },
]

const ICONS = {
  customer: Users,
  call: PhoneCall,
  agent: Bot,
  campaign: Megaphone,
  page: FileText,
}

export default function GlobalSearch() {
  const router = useRouter()
  const { currentOrg } = useOrg()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [customers, setCustomers] = useState<Customer[]>([])
  const [calls, setCalls] = useState<Call[]>([])
  const [activeIdx, setActiveIdx] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  // Cmd-K / Ctrl-K toggle
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen(o => !o)
      }
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  // Load search corpus when opened
  useEffect(() => {
    if (!open) return
    if (customers.length || calls.length) return
    Promise.all([getCustomers(0, 100), getCalls(0, 50)])
      .then(([c, k]) => { setCustomers(c); setCalls(k) })
      .catch(() => {})
  }, [open, customers.length, calls.length])

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50)
    else { setQ(''); setActiveIdx(0) }
  }, [open])

  const results: Result[] = useMemo(() => {
    if (!q.trim()) return STATIC_PAGES.slice(0, 8)
    const needle = q.toLowerCase()
    const out: Result[] = []

    STATIC_PAGES.forEach(p => {
      if (p.label.toLowerCase().includes(needle)) out.push(p)
    })

    customers.forEach(c => {
      if (
        c.name?.toLowerCase().includes(needle) ||
        c.phone?.includes(q) ||
        c.loan_account_number?.toLowerCase().includes(needle)
      ) {
        out.push({
          id: c.id,
          label: c.name,
          sub: `${c.loan_account_number} · ${c.phone}`,
          type: 'customer',
          href: `/customers/${c.id}`,
        })
      }
    })

    calls.forEach(call => {
      if (call.id.toLowerCase().includes(needle) || call.outcome?.toLowerCase().includes(needle)) {
        out.push({
          id: call.id,
          label: `Call ${call.id.slice(0, 8)}`,
          sub: `${call.outcome || call.status} · ${call.language_used}`,
          type: 'call',
          href: `/calls`,
        })
      }
    })

    return out.slice(0, 20)
  }, [q, customers, calls])

  useEffect(() => { setActiveIdx(0) }, [q])

  const select = (r: Result) => {
    router.push(r.href)
    setOpen(false)
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIdx(i => Math.min(results.length - 1, i + 1)) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActiveIdx(i => Math.max(0, i - 1)) }
    if (e.key === 'Enter' && results[activeIdx]) select(results[activeIdx])
  }

  if (!currentOrg) return null
  if (!open) return null

  return (
    <div className="fixed inset-0 z-[90] bg-black/40 backdrop-blur-sm flex items-start justify-center pt-[10vh]" onClick={() => setOpen(false)}>
      <div
        className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-xl mx-4 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <Search size={17} className="text-slate-400" />
          <input
            ref={inputRef}
            value={q}
            onChange={e => setQ(e.target.value)}
            onKeyDown={onKey}
            placeholder="Search customers, calls, pages…"
            className="flex-1 bg-transparent outline-none text-sm text-slate-900 dark:text-white placeholder-slate-400"
          />
          <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-400">ESC</kbd>
          <button onClick={() => setOpen(false)} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
            <X size={14} className="text-slate-400" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto py-2">
          {results.length === 0 ? (
            <div className="px-6 py-8 text-center text-sm text-slate-400">No results</div>
          ) : results.map((r, i) => {
            const Icon = ICONS[r.type]
            return (
              <button
                key={r.id}
                onClick={() => select(r)}
                onMouseEnter={() => setActiveIdx(i)}
                className={cn(
                  'w-full flex items-center gap-3 px-5 py-2.5 text-left transition-colors',
                  i === activeIdx ? 'bg-brand-50 dark:bg-brand-950/30' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                )}
              >
                <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center', i === activeIdx ? 'bg-brand-100 dark:bg-brand-900' : 'bg-slate-100 dark:bg-slate-800')}>
                  <Icon size={14} className={i === activeIdx ? 'text-brand-600' : 'text-slate-500'} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{r.label}</p>
                  {r.sub && <p className="text-xs text-slate-400 truncate">{r.sub}</p>}
                </div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">{r.type}</span>
                <ArrowRight size={14} className="text-slate-300" />
              </button>
            )
          })}
        </div>

        <div className="px-5 py-3 bg-slate-50 dark:bg-slate-950/40 border-t border-slate-100 dark:border-slate-800 flex items-center gap-4 text-[10px] text-slate-400">
          <span><kbd className="font-mono px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">↑↓</kbd> Navigate</span>
          <span><kbd className="font-mono px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">↵</kbd> Open</span>
          <span className="ml-auto"><kbd className="font-mono px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">⌘K</kbd> Toggle</span>
        </div>
      </div>
    </div>
  )
}
