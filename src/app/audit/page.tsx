'use client'
import { useEffect, useState, useMemo } from 'react'
import { FileSearch, Search, User as UserIcon, Download, ShieldCheck, Phone, IndianRupee, Megaphone, Bot, Users as UsersIcon, Settings as SettingsIcon, LogIn, AlertCircle } from 'lucide-react'
import { useOrg } from '@/lib/org'
import { getAuditEntries, type AuditEntry, ACTION_LABELS, ACTION_CATEGORY } from '@/lib/audit'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 30

const CATEGORY_ICON: Record<string, typeof FileSearch> = {
  calls: Phone,
  customers: UsersIcon,
  agents: Bot,
  payments: IndianRupee,
  campaigns: Megaphone,
  compliance: ShieldCheck,
  reports: FileSearch,
  settings: SettingsIcon,
  auth: LogIn,
}

function timeAgo(dateStr: string): string {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000)
  if (diff < 60) return `${diff}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}d ago`
  return new Date(dateStr).toLocaleDateString('en-IN')
}

export default function AuditPage() {
  const { currentOrg } = useOrg()
  const [entries, setEntries] = useState<AuditEntry[]>([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<string>('all')
  const [page, setPage] = useState(1)

  useEffect(() => {
    if (!currentOrg) return
    setEntries(getAuditEntries(currentOrg.id))
    const i = setInterval(() => setEntries(getAuditEntries(currentOrg.id)), 5000)
    return () => clearInterval(i)
  }, [currentOrg])

  const filtered = useMemo(() => {
    return entries.filter(e => {
      if (category !== 'all' && ACTION_CATEGORY[e.action] !== category) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        return (
          e.actorName.toLowerCase().includes(q) ||
          e.action.toLowerCase().includes(q) ||
          (e.targetLabel?.toLowerCase().includes(q) ?? false) ||
          ACTION_LABELS[e.action]?.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [entries, search, category])

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const view = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const exportCsv = () => {
    const headers = ['timestamp', 'actor', 'role', 'action', 'category', 'target', 'meta']
    const rows = filtered.map(e => [
      e.createdAt, e.actorName, e.actorRole,
      ACTION_LABELS[e.action] || e.action,
      ACTION_CATEGORY[e.action] || 'other',
      e.targetLabel || e.target || '',
      e.meta ? JSON.stringify(e.meta) : '',
    ])
    const csv = [headers, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `audit-log-${new Date().toISOString().slice(0, 10)}.csv`; a.click()
    URL.revokeObjectURL(url)
  }

  const cats = ['all', 'calls', 'customers', 'compliance', 'payments', 'campaigns', 'agents', 'reports', 'settings', 'auth']

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <span className="eyebrow">Governance</span>
          <h1 className="page-title mt-1.5">Audit log</h1>
          <p className="text-[13px] text-text-sub-600 mt-2 max-w-lg">
            Immutable record of every action taken in your organization, updated in real time.
          </p>
        </div>
        <button onClick={exportCsv} disabled={filtered.length === 0} className="btn-secondary disabled:opacity-50">
          <Download size={13} /> Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="card p-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[240px]">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-soft-400" />
            <input
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1) }}
              placeholder="Search actor, action, or target…"
              className="input pl-9 !h-9 text-[13px]"
            />
          </div>
          <div className="flex items-center gap-1 flex-wrap">
            {cats.map(c => (
              <button
                key={c}
                onClick={() => { setCategory(c); setPage(1) }}
                className={cn(
                  'px-2.5 py-1.5 rounded-md text-[12px] font-medium capitalize transition-colors',
                  category === c
                    ? 'bg-primary-lighter text-primary-darker'
                    : 'text-text-sub-600 hover:bg-bg-weak-50 hover:text-text-strong-950'
                )}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {view.length === 0 ? (
          <div className="p-14 text-center">
            <FileSearch size={28} className="mx-auto mb-3 text-text-soft-400 opacity-50" />
            <p className="text-[13px] font-medium text-text-strong-950">No audit entries yet</p>
            <p className="text-[12px] text-text-soft-400 mt-1">Actions across your dashboard will appear here in real time.</p>
          </div>
        ) : (
          <div className="divide-y divide-stroke-soft-200">
            {view.map(e => {
              const cat = ACTION_CATEGORY[e.action] || 'other'
              const Icon = CATEGORY_ICON[cat] || AlertCircle
              return (
                <div key={e.id} className="px-5 py-3 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-md bg-bg-weak-50 flex items-center justify-center shrink-0 text-text-sub-600">
                    <Icon size={13} strokeWidth={1.75} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-[13px] font-medium text-text-strong-950">{ACTION_LABELS[e.action] || e.action}</p>
                      {e.targetLabel && (
                        <code className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-bg-weak-50 text-text-sub-600 truncate max-w-[200px]">
                          {e.targetLabel.length > 40 ? e.targetLabel.slice(0, 40) + '…' : e.targetLabel}
                        </code>
                      )}
                      <span className="badge text-[10px] uppercase tracking-wider">{cat}</span>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-text-soft-400 mt-1">
                      <span className="flex items-center gap-1"><UserIcon size={10} /> {e.actorName} · <span className="uppercase tracking-wider">{e.actorRole}</span></span>
                      {e.meta && Object.keys(e.meta).length > 0 && (
                        <span className="font-mono truncate max-w-[280px]">{JSON.stringify(e.meta)}</span>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[12px] text-text-sub-600 tabular">{timeAgo(e.createdAt)}</p>
                    <p className="text-[10px] text-text-soft-400 mt-0.5 tabular">{new Date(e.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</p>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {pages > 1 && (
          <div className="px-5 py-3 border-t border-stroke-soft-200 flex items-center justify-between">
            <p className="text-[11px] text-text-soft-400 tabular">
              {((page - 1) * PAGE_SIZE) + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}
            </p>
            <div className="flex items-center gap-1">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary !h-8 !px-3 text-[12px] disabled:opacity-30">Prev</button>
              <span className="px-3 text-[12px] text-text-sub-600 tabular">Page {page} of {pages}</span>
              <button onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page === pages} className="btn-secondary !h-8 !px-3 text-[12px] disabled:opacity-30">Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
