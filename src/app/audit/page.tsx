'use client'
import { useEffect, useState, useMemo } from 'react'
import { FileSearch, Search, Calendar, User as UserIcon, Filter, Download, ShieldCheck, Phone, IndianRupee, Megaphone, Bot, Users as UsersIcon, Settings as SettingsIcon, LogIn, AlertCircle } from 'lucide-react'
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

const CATEGORY_COLOR: Record<string, string> = {
  calls: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40',
  customers: 'text-brand-600 bg-brand-50 dark:bg-brand-950/40',
  agents: 'text-purple-600 bg-purple-50 dark:bg-purple-950/40',
  payments: 'text-amber-600 bg-amber-50 dark:bg-amber-950/40',
  campaigns: 'text-cyan-600 bg-cyan-50 dark:bg-cyan-950/40',
  compliance: 'text-rose-600 bg-rose-50 dark:bg-rose-950/40',
  reports: 'text-slate-600 bg-slate-100 dark:bg-slate-800',
  settings: 'text-slate-600 bg-slate-100 dark:bg-slate-800',
  auth: 'text-slate-600 bg-slate-100 dark:bg-slate-800',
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
    // Re-read every 5s to catch new entries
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
      e.createdAt,
      e.actorName,
      e.actorRole,
      ACTION_LABELS[e.action] || e.action,
      ACTION_CATEGORY[e.action] || 'other',
      e.targetLabel || e.target || '',
      e.meta ? JSON.stringify(e.meta) : '',
    ])
    const csv = [headers, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `audit-log-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <FileSearch size={24} className="text-brand-500" />
            Audit log
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Immutable record of every action taken in your organization. Updated in real time.
          </p>
        </div>
        <button onClick={exportCsv} disabled={filtered.length === 0} className="btn-secondary disabled:opacity-50">
          <Download size={14} /> Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
            placeholder="Search by actor, action, or target…"
            className="input pl-9 py-2 text-sm"
          />
        </div>
        <select
          value={category}
          onChange={e => { setCategory(e.target.value); setPage(1) }}
          className="input py-2 text-sm max-w-[200px]"
        >
          <option value="all">All categories</option>
          <option value="calls">Calls</option>
          <option value="customers">Customers</option>
          <option value="compliance">Compliance</option>
          <option value="payments">Payments</option>
          <option value="campaigns">Campaigns</option>
          <option value="agents">Agents</option>
          <option value="reports">Reports</option>
          <option value="settings">Settings</option>
          <option value="auth">Auth</option>
        </select>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {view.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <FileSearch size={32} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm font-medium">No audit entries yet</p>
            <p className="text-xs mt-1">Actions across your dashboard will appear here.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {view.map(e => {
              const cat = ACTION_CATEGORY[e.action] || 'other'
              const Icon = CATEGORY_ICON[cat] || AlertCircle
              return (
                <div key={e.id} className="px-5 py-3.5 flex items-center gap-4">
                  <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center shrink-0', CATEGORY_COLOR[cat] || 'bg-slate-100')}>
                    <Icon size={14} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{ACTION_LABELS[e.action] || e.action}</p>
                      {e.targetLabel && (
                        <code className="text-xs font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                          {e.targetLabel.length > 40 ? e.targetLabel.slice(0, 40) + '…' : e.targetLabel}
                        </code>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-400 mt-1">
                      <span className="flex items-center gap-1"><UserIcon size={11} /> {e.actorName} · {e.actorRole}</span>
                      {e.meta && Object.keys(e.meta).length > 0 && (
                        <span className="font-mono text-[10px] truncate max-w-[300px]">{JSON.stringify(e.meta)}</span>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs text-slate-500 dark:text-slate-400">{timeAgo(e.createdAt)}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">{new Date(e.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</p>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {pages > 1 && (
          <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <p className="text-xs text-slate-400">
              {((page - 1) * PAGE_SIZE) + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}
            </p>
            <div className="flex items-center gap-1">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary text-xs disabled:opacity-30">Prev</button>
              <span className="px-3 text-xs text-slate-500">Page {page} / {pages}</span>
              <button onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page === pages} className="btn-secondary text-xs disabled:opacity-30">Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
