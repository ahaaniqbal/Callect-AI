'use client'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, PlayCircle, PauseCircle, Beaker, TrendingUp, Users, Phone, IndianRupee, FileCheck, ArrowUpRight } from 'lucide-react'
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, CartesianGrid } from 'recharts'
import { campaignsApi, type Campaign } from '@/lib/mocks/campaigns'
import { agentsApi, type Agent } from '@/lib/mocks/agents'
import { useOrg } from '@/lib/org'
import { useToast } from '@/lib/toast'
import { logAudit } from '@/lib/audit'
import { formatCurrency, formatDate, cn } from '@/lib/utils'

const STATUS_BAND: Record<Campaign['status'], string> = {
  draft:     'text-text-sub-600 bg-bg-weak-50',
  running:   'text-success-darker bg-success-lighter',
  paused:    'text-warning-darker bg-warning-lighter',
  completed: 'text-text-sub-600 bg-bg-weak-50',
}

const OUTCOME_PALETTE = [
  { key: 'Promise to Pay', color: '#1FC16B' },
  { key: 'Already Paid',   color: '#176C3F' },
  { key: 'Refused',        color: '#FB3748' },
  { key: 'Callback',       color: '#335CFF' },
  { key: 'Escalated',      color: '#F17B2C' },
]

export default function CampaignDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const { currentOrg } = useOrg()
  const { showToast } = useToast()
  const [campaign, setCampaign] = useState<Campaign | null>(null)
  const [agent, setAgent] = useState<Agent | null>(null)

  useEffect(() => {
    if (!currentOrg || !params?.id) return
    const c = campaignsApi.get(currentOrg.id, params.id)
    if (!c) { router.replace('/campaigns'); return }
    setCampaign(c)
    const a = agentsApi.get(currentOrg.id, c.agentId)
    setAgent(a || null)
  }, [currentOrg, params?.id, router])

  if (!campaign) return null

  const conversionRate = campaign.callsMade ? Math.round((campaign.conversions / campaign.callsMade) * 100) : 0
  const dailyCalls = Array.from({ length: 14 }).map((_, i) => ({
    day:   new Date(Date.now() - (13 - i) * 86400000).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
    calls: Math.floor((campaign.callsMade / 14) * (0.6 + Math.random())),
  }))
  const outcomesData = [
    { name: OUTCOME_PALETTE[0].key, value: Math.floor(campaign.conversions * 0.7), color: OUTCOME_PALETTE[0].color },
    { name: OUTCOME_PALETTE[1].key, value: Math.floor(campaign.conversions * 0.3), color: OUTCOME_PALETTE[1].color },
    { name: OUTCOME_PALETTE[2].key, value: Math.floor((campaign.callsMade - campaign.conversions) * 0.4), color: OUTCOME_PALETTE[2].color },
    { name: OUTCOME_PALETTE[3].key, value: Math.floor((campaign.callsMade - campaign.conversions) * 0.35), color: OUTCOME_PALETTE[3].color },
    { name: OUTCOME_PALETTE[4].key, value: Math.floor((campaign.callsMade - campaign.conversions) * 0.25), color: OUTCOME_PALETTE[4].color },
  ]
  const outcomesTotal = outcomesData.reduce((s, o) => s + o.value, 0) || 1

  const toggle = () => {
    if (!currentOrg) return
    const next = campaign.status === 'running' ? 'paused' : 'running'
    const updated = campaignsApi.update(currentOrg.id, campaign.id, { status: next })
    if (updated) {
      setCampaign(updated)
      logAudit(next === 'running' ? 'campaign.started' : 'campaign.paused', { target: campaign.id, targetLabel: campaign.name })
      showToast(`Campaign ${next}`, 'success')
    }
  }

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      <Link href="/campaigns" className="inline-flex items-center gap-1.5 text-[12px] text-text-sub-600 hover:text-text-strong-950">
        <ArrowLeft size={12} /> Back to campaigns
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <span className="eyebrow">Campaign</span>
            <span className="w-0.5 h-0.5 rounded-full bg-text-soft-400" />
            <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] uppercase tracking-wider font-medium', STATUS_BAND[campaign.status])}>
              <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />
              {campaign.status}
            </span>
          </div>
          <h1 className="page-title">{campaign.name}</h1>
          <p className="text-[13px] text-text-sub-600 mt-2 tabular">
            {formatDate(campaign.startDate)} → {formatDate(campaign.endDate)} · Window {campaign.callWindowStart}–{campaign.callWindowEnd} · Max {campaign.maxCallsPerDay}/day
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/campaigns/${campaign.id}/ab-test`} className="btn-secondary">
            <Beaker size={13} /> A/B test
          </Link>
          {(campaign.status === 'running' || campaign.status === 'paused') && (
            <button onClick={toggle} className="btn-primary">
              {campaign.status === 'running' ? <><PauseCircle size={13} /> Pause</> : <><PlayCircle size={13} /> Resume</>}
            </button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'Cohort',     value: campaign.borrowersInCohort,                icon: Users },
          { label: 'Calls made', value: campaign.callsMade,                        icon: Phone },
          { label: 'Promises',   value: campaign.conversions,                      icon: FileCheck },
          { label: 'Conv. rate', value: `${conversionRate}%`,                      icon: TrendingUp },
          { label: 'Recovered',  value: formatCurrency(campaign.totalRecovered),   icon: IndianRupee },
        ].map(s => {
          const Icon = s.icon
          return (
            <div key={s.label} className="card p-4">
              <div className="flex items-center gap-1.5 text-text-sub-600">
                <Icon size={12} strokeWidth={1.75} />
                <span className="text-[11.5px] font-medium">{s.label}</span>
              </div>
              <p className="font-display text-[26px] leading-none mt-3 tabular text-text-strong-950">{s.value}</p>
            </div>
          )
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="section-title">Calls per day</p>
              <p className="section-subtitle">Last 14 days</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyCalls} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="campCallsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%"   stopColor="#1FC16B" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="#1FC16B" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E1E4EA" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#99A0AE' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#99A0AE' }} axisLine={false} tickLine={false} width={32} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 10,
                    border: '1px solid #E1E4EA',
                    fontSize: 12,
                    padding: '8px 10px',
                    boxShadow: '0 6px 10px 0 rgba(14,18,27,0.06)',
                  }}
                  cursor={{ stroke: '#CACFD8', strokeWidth: 1 }}
                />
                <Area type="monotone" dataKey="calls" stroke="#1FC16B" strokeWidth={2} fill="url(#campCallsGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <p className="section-title">Outcomes</p>
          <p className="section-subtitle">By call result</p>
          <div className="relative mt-3">
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={outcomesData} dataKey="value" innerRadius={48} outerRadius={70} paddingAngle={2}>
                    {outcomesData.map((d, i) => <Cell key={i} fill={d.color} stroke="none" />)}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #E1E4EA', fontSize: 12, padding: '6px 10px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <p className="font-display text-[20px] leading-none tabular text-text-strong-950">{outcomesTotal}</p>
              <p className="text-[10px] uppercase tracking-wider text-text-soft-400 mt-1">total</p>
            </div>
          </div>
          <div className="mt-4 space-y-1.5">
            {outcomesData.map(o => (
              <div key={o.name} className="flex items-center justify-between text-[12px]">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: o.color }} />
                  <span className="text-text-sub-600 truncate">{o.name}</span>
                </div>
                <span className="font-medium text-text-strong-950 tabular shrink-0">{o.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Config */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="card p-5">
          <p className="section-title mb-4">Cohort</p>
          <dl className="space-y-2.5 text-[13px]">
            <div className="flex justify-between"><dt className="text-text-soft-400">Risk levels</dt><dd className="font-medium text-text-strong-950">{campaign.cohort.riskLevels.join(', ')}</dd></div>
            <div className="flex justify-between"><dt className="text-text-soft-400">DPD</dt><dd className="font-medium text-text-strong-950 tabular">{campaign.cohort.dpdMin}–{campaign.cohort.dpdMax} days</dd></div>
            <div className="flex justify-between"><dt className="text-text-soft-400">Outstanding</dt><dd className="font-medium text-text-strong-950 tabular">{formatCurrency(campaign.cohort.outstandingMin)} – {formatCurrency(campaign.cohort.outstandingMax)}</dd></div>
            <div className="flex justify-between"><dt className="text-text-soft-400">Languages</dt><dd className="font-medium text-text-strong-950">{campaign.cohort.languages.join(', ')}</dd></div>
          </dl>
        </div>

        <div className="card p-5">
          <p className="section-title mb-4">Configuration</p>
          {agent && (
            <div className="flex items-center gap-3 mb-4 pb-4 border-b border-stroke-soft-200">
              <div className="w-10 h-10 rounded-md bg-primary-lighter text-primary-darker flex items-center justify-center font-display text-[15px]">
                {agent.name[0]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-medium text-text-strong-950 truncate">{agent.name}</p>
                <p className="text-[11px] text-text-soft-400 truncate">{agent.language_label} · {agent.tone}</p>
              </div>
              <Link href={`/agents/${agent.id}`} className="text-[12px] font-medium text-text-sub-600 hover:text-text-strong-950 inline-flex items-center gap-1">
                Edit <ArrowUpRight size={11} />
              </Link>
            </div>
          )}
          <dl className="space-y-2.5 text-[13px]">
            <div className="flex justify-between"><dt className="text-text-soft-400">Script</dt><dd className="font-medium text-text-strong-950 truncate max-w-[60%]">{campaign.scriptName}</dd></div>
            <div className="flex justify-between"><dt className="text-text-soft-400">Window</dt><dd className="font-medium text-text-strong-950 tabular">{campaign.callWindowStart} – {campaign.callWindowEnd}</dd></div>
            <div className="flex justify-between"><dt className="text-text-soft-400">Max/day</dt><dd className="font-medium text-text-strong-950 tabular">{campaign.maxCallsPerDay} calls</dd></div>
            <div className="flex justify-between"><dt className="text-text-soft-400">Created</dt><dd className="font-medium text-text-strong-950 tabular">{formatDate(campaign.createdAt)}</dd></div>
          </dl>
        </div>
      </div>
    </div>
  )
}
