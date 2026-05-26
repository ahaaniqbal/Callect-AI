'use client'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, PlayCircle, PauseCircle, Beaker, TrendingUp, Users, Phone, IndianRupee, Calendar, Bot, FileCheck } from 'lucide-react'
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, PieChart, Pie, Cell } from 'recharts'
import { campaignsApi, type Campaign } from '@/lib/mocks/campaigns'
import { agentsApi, type Agent } from '@/lib/mocks/agents'
import { useOrg } from '@/lib/org'
import { useToast } from '@/lib/toast'
import { logAudit } from '@/lib/audit'
import { formatCurrency, formatDate, cn } from '@/lib/utils'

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
    day: new Date(Date.now() - (13 - i) * 86400000).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
    calls: Math.floor((campaign.callsMade / 14) * (0.6 + Math.random())),
  }))

  const outcomesData = [
    { name: 'Promise to Pay', value: Math.floor(campaign.conversions * 0.7), color: '#10b981' },
    { name: 'Already Paid', value: Math.floor(campaign.conversions * 0.3), color: '#0c8fe7' },
    { name: 'Refused', value: Math.floor((campaign.callsMade - campaign.conversions) * 0.4), color: '#f43f5e' },
    { name: 'Callback', value: Math.floor((campaign.callsMade - campaign.conversions) * 0.35), color: '#f59e0b' },
    { name: 'Escalated', value: Math.floor((campaign.callsMade - campaign.conversions) * 0.25), color: '#a855f7' },
  ]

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
    <div className="max-w-7xl mx-auto space-y-6">
      <Link href="/campaigns" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft size={14} /> Back to campaigns
      </Link>

      {/* Header */}
      <div className="card p-6">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-widest font-semibold text-cyan-600 mb-2">Campaign · {campaign.status}</p>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">{campaign.name}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
              {formatDate(campaign.startDate)} → {formatDate(campaign.endDate)} · Window {campaign.callWindowStart}–{campaign.callWindowEnd} · Max {campaign.maxCallsPerDay}/day
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link href={`/campaigns/${campaign.id}/ab-test`} className="btn-secondary">
              <Beaker size={14} /> A/B test
            </Link>
            {(campaign.status === 'running' || campaign.status === 'paused') && (
              <button onClick={toggle} className="btn-primary">
                {campaign.status === 'running' ? <><PauseCircle size={14} /> Pause</> : <><PlayCircle size={14} /> Resume</>}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="card p-4">
          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-slate-400"><Users size={10} /> Cohort</div>
          <p className="text-xl font-display font-bold text-slate-900 dark:text-white mt-1">{campaign.borrowersInCohort}</p>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-slate-400"><Phone size={10} /> Calls made</div>
          <p className="text-xl font-display font-bold text-brand-600 mt-1">{campaign.callsMade}</p>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-slate-400"><FileCheck size={10} /> Promises</div>
          <p className="text-xl font-display font-bold text-emerald-600 mt-1">{campaign.conversions}</p>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-slate-400"><TrendingUp size={10} /> Conv. rate</div>
          <p className="text-xl font-display font-bold text-brand-600 mt-1">{conversionRate}%</p>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-slate-400"><IndianRupee size={10} /> Recovered</div>
          <p className="text-xl font-display font-bold text-emerald-600 mt-1">{formatCurrency(campaign.totalRecovered)}</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-6 lg:col-span-2">
          <h2 className="font-display font-bold text-base text-slate-900 dark:text-white mb-4">Calls per day (last 14d)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyCalls}>
                <defs>
                  <linearGradient id="callsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0c8fe7" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="#0c8fe7" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="day" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                <Area type="monotone" dataKey="calls" stroke="#0c8fe7" strokeWidth={2} fill="url(#callsGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="font-display font-bold text-base text-slate-900 dark:text-white mb-4">Outcomes</h2>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={outcomesData} dataKey="value" innerRadius={45} outerRadius={75} paddingAngle={2}>
                  {outcomesData.map((d, i) => <Cell key={i} fill={d.color} />)}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 space-y-1.5">
            {outcomesData.map(o => (
              <div key={o.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: o.color }} />
                  <span className="text-slate-600 dark:text-slate-400">{o.name}</span>
                </div>
                <span className="font-bold text-slate-700 dark:text-slate-300 tabular-nums">{o.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Config */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card p-6">
          <h2 className="font-display font-bold text-base text-slate-900 dark:text-white mb-4">Cohort</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-slate-400">Risk levels</dt><dd className="font-medium text-slate-700 dark:text-slate-300">{campaign.cohort.riskLevels.join(', ')}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-400">DPD</dt><dd className="font-medium text-slate-700 dark:text-slate-300">{campaign.cohort.dpdMin}–{campaign.cohort.dpdMax} days</dd></div>
            <div className="flex justify-between"><dt className="text-slate-400">Outstanding</dt><dd className="font-medium text-slate-700 dark:text-slate-300">{formatCurrency(campaign.cohort.outstandingMin)} – {formatCurrency(campaign.cohort.outstandingMax)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-400">Languages</dt><dd className="font-medium text-slate-700 dark:text-slate-300">{campaign.cohort.languages.join(', ')}</dd></div>
          </dl>
        </div>

        <div className="card p-6">
          <h2 className="font-display font-bold text-base text-slate-900 dark:text-white mb-4">Configuration</h2>
          {agent && (
            <div className="flex items-center gap-3 mb-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className={cn('w-12 h-12 rounded-xl bg-gradient-to-br flex items-center justify-center text-white font-bold', agent.color)}>
                {agent.name[0]}
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{agent.name}</p>
                <p className="text-xs text-slate-400">{agent.flag} {agent.language_label} · {agent.tone}</p>
              </div>
              <Link href={`/agents/${agent.id}`} className="ml-auto text-xs text-brand-500 hover:text-brand-600 font-medium">
                Edit →
              </Link>
            </div>
          )}
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-slate-400">Script</dt><dd className="font-medium text-slate-700 dark:text-slate-300 truncate max-w-[60%]">{campaign.scriptName}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-400">Window</dt><dd className="font-medium text-slate-700 dark:text-slate-300">{campaign.callWindowStart} – {campaign.callWindowEnd}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-400">Max/day</dt><dd className="font-medium text-slate-700 dark:text-slate-300">{campaign.maxCallsPerDay} calls</dd></div>
            <div className="flex justify-between"><dt className="text-slate-400">Created</dt><dd className="font-medium text-slate-700 dark:text-slate-300">{formatDate(campaign.createdAt)}</dd></div>
          </dl>
        </div>
      </div>
    </div>
  )
}
