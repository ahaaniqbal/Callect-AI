'use client'
import { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import { Megaphone, Plus, PlayCircle, PauseCircle, CheckCircle, Edit3, Search, TrendingUp, Users, Phone, IndianRupee } from 'lucide-react'
import { campaignsApi, type Campaign, type CampaignStatus } from '@/lib/mocks/campaigns'
import { agentsApi } from '@/lib/mocks/agents'
import { useOrg } from '@/lib/org'
import { useToast } from '@/lib/toast'
import { logAudit } from '@/lib/audit'
import { formatCurrency, formatDate, cn } from '@/lib/utils'

const STATUS_BADGE: Record<CampaignStatus, string> = {
  draft:     'text-slate-600 bg-slate-100 dark:bg-slate-800',
  running:   'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40',
  paused:    'text-amber-600 bg-amber-50 dark:bg-amber-950/40',
  completed: 'text-brand-600 bg-brand-50 dark:bg-brand-950/40',
}

const STATUS_ICON: Record<CampaignStatus, typeof PlayCircle> = {
  draft: Edit3,
  running: PlayCircle,
  paused: PauseCircle,
  completed: CheckCircle,
}

export default function CampaignsPage() {
  const { currentOrg } = useOrg()
  const { showToast } = useToast()
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [agents, setAgents] = useState<Record<string, string>>({})
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<CampaignStatus | 'all'>('all')

  useEffect(() => {
    if (!currentOrg) return
    setCampaigns(campaignsApi.list(currentOrg.id))
    const map: Record<string, string> = {}
    agentsApi.list(currentOrg.id).forEach(a => { map[a.id] = a.name })
    setAgents(map)
  }, [currentOrg])

  const filtered = useMemo(() => {
    return campaigns.filter(c => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        return c.name.toLowerCase().includes(q) || (agents[c.agentId] || '').toLowerCase().includes(q)
      }
      return true
    })
  }, [campaigns, search, statusFilter, agents])

  const stats = useMemo(() => ({
    total: campaigns.length,
    running: campaigns.filter(c => c.status === 'running').length,
    callsToday: campaigns.reduce((s, c) => s + Math.floor(c.callsMade / 7), 0),
    recovered: campaigns.reduce((s, c) => s + c.totalRecovered, 0),
  }), [campaigns])

  const toggle = (c: Campaign) => {
    if (!currentOrg) return
    const next = c.status === 'running' ? 'paused' : 'running'
    const updated = campaignsApi.update(currentOrg.id, c.id, { status: next })
    if (updated) {
      setCampaigns(prev => prev.map(x => x.id === c.id ? updated : x))
      logAudit(next === 'running' ? 'campaign.started' : 'campaign.paused', { target: c.id, targetLabel: c.name })
      showToast(`Campaign ${next}`, 'success', c.name)
    }
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <Megaphone size={24} className="text-cyan-500" />
            Recovery campaigns
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Build a cohort, pick an agent, schedule the calling — and let the AI work the list.
          </p>
        </div>
        <Link href="/campaigns/new" className="btn-primary">
          <Plus size={14} /> New campaign
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Total campaigns</p>
          <p className="text-2xl font-display font-bold text-slate-900 dark:text-white mt-1">{stats.total}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Currently running</p>
          <p className="text-2xl font-display font-bold text-emerald-600 mt-1">{stats.running}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Calls today (est.)</p>
          <p className="text-2xl font-display font-bold text-brand-600 mt-1">{stats.callsToday}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Total recovered</p>
          <p className="text-2xl font-display font-bold text-emerald-600 mt-1">{formatCurrency(stats.recovered)}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search campaigns…"
            className="input pl-9 py-2 text-sm"
          />
        </div>
        <div className="flex items-center gap-1">
          {(['all', 'running', 'paused', 'draft', 'completed'] as const).map(s => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors capitalize',
                statusFilter === s
                  ? 'bg-brand-500 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="card p-12 text-center text-slate-400">
            <Megaphone size={32} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm font-medium">No campaigns match your filters</p>
            <Link href="/campaigns/new" className="btn-primary mt-4 inline-flex">
              <Plus size={14} /> Create your first campaign
            </Link>
          </div>
        ) : filtered.map(c => {
          const conversionRate = c.callsMade ? Math.round((c.conversions / c.callsMade) * 100) : 0
          const StatusIcon = STATUS_ICON[c.status]
          return (
            <Link key={c.id} href={`/campaigns/${c.id}`} className="card p-5 hover:border-brand-300 transition-all block">
              <div className="flex items-start justify-between flex-wrap gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-display font-bold text-base text-slate-900 dark:text-white">{c.name}</p>
                    <span className={cn('badge gap-1', STATUS_BADGE[c.status])}>
                      <StatusIcon size={10} /> {c.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Agent: <span className="font-mono">{agents[c.agentId] || c.agentId}</span> ·
                    Started {formatDate(c.startDate)} → {formatDate(c.endDate)} ·
                    {c.cohort.languages.join(', ')}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {(c.status === 'running' || c.status === 'paused') && (
                    <button
                      onClick={(e) => { e.preventDefault(); toggle(c) }}
                      className={cn('btn-secondary', c.status === 'paused' && 'text-emerald-600')}
                    >
                      {c.status === 'running' ? <><PauseCircle size={14} /> Pause</> : <><PlayCircle size={14} /> Resume</>}
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 md:grid-cols-5 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-400"><Users size={9} /> Cohort</div>
                  <p className="text-lg font-display font-bold text-slate-900 dark:text-white mt-0.5">{c.borrowersInCohort}</p>
                </div>
                <div>
                  <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-400"><Phone size={9} /> Calls</div>
                  <p className="text-lg font-display font-bold text-slate-900 dark:text-white mt-0.5">{c.callsMade}</p>
                </div>
                <div>
                  <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-400"><CheckCircle size={9} /> Conv.</div>
                  <p className="text-lg font-display font-bold text-emerald-600 mt-0.5">{c.conversions}</p>
                </div>
                <div>
                  <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-400"><TrendingUp size={9} /> Rate</div>
                  <p className="text-lg font-display font-bold text-brand-600 mt-0.5">{conversionRate}%</p>
                </div>
                <div>
                  <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-400"><IndianRupee size={9} /> Recovered</div>
                  <p className="text-lg font-display font-bold text-emerald-600 mt-0.5">{formatCurrency(c.totalRecovered)}</p>
                </div>
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
