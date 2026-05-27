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
  draft:     'text-text-sub-600 bg-bg-weak-50',
  running:   'text-success-darker bg-success-lighter',
  paused:    'text-warning-darker bg-warning-lighter',
  completed: 'text-text-sub-600 bg-bg-weak-50',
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
    <div className="max-w-7xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <span className="eyebrow">Recovery</span>
          <h1 className="page-title mt-1.5">Campaigns</h1>
          <p className="text-[13px] text-text-sub-600 mt-2 max-w-lg leading-relaxed">
            Build a cohort, pick an agent, schedule the calling — and let the AI work the list.
          </p>
        </div>
        <Link href="/campaigns/new" className="btn-primary">
          <Plus size={13} /> New campaign
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Total campaigns',    value: stats.total },
          { label: 'Currently running',  value: stats.running },
          { label: 'Calls today (est.)', value: stats.callsToday },
          { label: 'Total recovered',    value: formatCurrency(stats.recovered) },
        ].map(s => (
          <div key={s.label} className="card p-4">
            <p className="text-[12px] font-medium text-text-sub-600">{s.label}</p>
            <p className="font-display text-[26px] leading-none mt-3 tabular text-text-strong-950">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="card p-2 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[240px]">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-soft-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search campaigns…"
            className="input pl-9 !h-9 text-[13px]"
          />
        </div>
        <div className="flex items-center gap-1">
          {(['all', 'running', 'paused', 'draft', 'completed'] as const).map(s => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={cn(
                'px-2.5 py-1.5 rounded-md text-[12px] font-medium capitalize transition-colors',
                statusFilter === s
                  ? 'bg-primary-lighter text-primary-darker'
                  : 'text-text-sub-600 hover:bg-bg-weak-50 hover:text-text-strong-950'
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
          <div className="card p-14 text-center">
            <Megaphone size={26} className="mx-auto mb-3 text-text-soft-400 opacity-50" />
            <p className="text-[13px] font-medium text-text-strong-950">No campaigns match your filters</p>
            <Link href="/campaigns/new" className="btn-primary mt-4 inline-flex">
              <Plus size={13} /> Create your first campaign
            </Link>
          </div>
        ) : filtered.map(c => {
          const conversionRate = c.callsMade ? Math.round((c.conversions / c.callsMade) * 100) : 0
          const StatusIcon = STATUS_ICON[c.status]
          return (
            <Link key={c.id} href={`/campaigns/${c.id}`} className="card p-5 hover:shadow-regular hover:border-primary-light transition-all block">
              <div className="flex items-start justify-between flex-wrap gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-[15px] font-medium text-text-strong-950">{c.name}</p>
                    <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] uppercase tracking-wider font-medium', STATUS_BADGE[c.status])}>
                      <StatusIcon size={10} /> {c.status}
                    </span>
                  </div>
                  <p className="text-[11.5px] text-text-soft-400 mt-1.5 tabular">
                    Agent <span className="font-mono text-text-sub-600">{agents[c.agentId] || c.agentId}</span> · {formatDate(c.startDate)} → {formatDate(c.endDate)} · {c.cohort.languages.join(', ')}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {(c.status === 'running' || c.status === 'paused') && (
                    <button
                      onClick={(e) => { e.preventDefault(); toggle(c) }}
                      className="btn-secondary"
                    >
                      {c.status === 'running' ? <><PauseCircle size={13} /> Pause</> : <><PlayCircle size={13} /> Resume</>}
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 md:grid-cols-5 gap-3 pt-4 border-t border-stroke-soft-200">
                {[
                  { icon: Users,       label: 'Cohort',     value: c.borrowersInCohort },
                  { icon: Phone,       label: 'Calls',      value: c.callsMade },
                  { icon: CheckCircle, label: 'Conv.',      value: c.conversions },
                  { icon: TrendingUp,  label: 'Rate',       value: `${conversionRate}%` },
                  { icon: IndianRupee, label: 'Recovered',  value: formatCurrency(c.totalRecovered) },
                ].map(s => {
                  const Icon = s.icon
                  return (
                    <div key={s.label}>
                      <div className="flex items-center gap-1.5 text-text-soft-400">
                        <Icon size={10} strokeWidth={1.75} />
                        <span className="text-[10px] uppercase tracking-wider font-medium">{s.label}</span>
                      </div>
                      <p className="font-display text-[20px] leading-none mt-2 tabular text-text-strong-950">{s.value}</p>
                    </div>
                  )
                })}
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
