'use client'
import { useEffect, useState } from 'react'
import {
  getDashboard, getCallsByOutcome, getCallsByDay, getSentimentDist,
  DashboardData, OutcomeData, DayData, SentimentData
} from '@/lib/api'
import StatCard from '@/components/dashboard/StatCard'
import {
  Users, PhoneCall, TrendingUp, CheckCircle2,
  AlertTriangle, Clock, PhoneOff, Smile, ArrowUpRight, Calendar
} from 'lucide-react'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { formatDuration, cn } from '@/lib/utils'
import Link from 'next/link'

// AlignUI green-coordinated chart palette
const OUTCOME_COLORS: Record<string, string> = {
  promise_to_pay:     '#1FC16B', // primary-base (green)
  already_paid:       '#176C3F', // primary-darker (deep green)
  callback_requested: '#335CFF', // information-base (blue)
  refused:            '#FB3748', // error-base (red)
  escalated:          '#F17B2C', // warning-base (orange)
  abusive:            '#710E21', // error-darker
  incomplete:         '#CACFD8', // bg-sub-300
  not_reachable:      '#99A0AE', // text-soft-400
}

const SENTIMENT_COLORS: Record<string, string> = {
  cooperative: '#1FC16B',
  neutral:     '#99A0AE',
  distressed:  '#F17B2C',
  angry:       '#FB3748',
}

const OUTCOME_LABELS: Record<string, string> = {
  promise_to_pay:     'Promise to pay',
  already_paid:       'Already paid',
  callback_requested: 'Callback',
  refused:            'Refused',
  escalated:          'Escalated',
  abusive:            'Abusive',
  incomplete:         'Incomplete',
  not_reachable:      'Unreachable',
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [outcomes, setOutcomes] = useState<OutcomeData[]>([])
  const [byDay, setByDay] = useState<DayData[]>([])
  const [sentiment, setSentiment] = useState<SentimentData[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      getDashboard(), getCallsByOutcome(), getCallsByDay(7), getSentimentDist()
    ]).then(([d, o, day, s]) => {
      setData(d); setOutcomes(o); setByDay(day); setSentiment(s)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-7 h-7 border-2 border-primary-base border-t-transparent rounded-full animate-spin" />
    </div>
  )

  if (!data) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-sm text-text-soft-400">Failed to load dashboard data.</div>
    </div>
  )

  const d = data
  const totalOutcomes = outcomes.reduce((s, o) => s + o.count, 0) || 1

  return (
    <div className="space-y-7 max-w-7xl mx-auto">

      {/* Header — minimal, editorial */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <p className="eyebrow mb-2">Today · {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}</p>
          <h1 className="page-title">Overview</h1>
          <p className="text-[13px] text-text-sub-600 mt-1.5">
            Recovery performance for {d.customers.total.toLocaleString('en-IN')} borrowers under management.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn-secondary">
            <Calendar size={13} /> Last 7 days
          </button>
          <Link href="/campaigns/new" className="btn-primary">
            New campaign <ArrowUpRight size={13} />
          </Link>
        </div>
      </div>

      {/* Top KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Total borrowers"
          value={d.customers.total.toLocaleString('en-IN')}
          sub={`${d.customers.critical} critical · ${d.customers.high_risk} high risk`}
          icon={Users}
        />
        <StatCard
          label="Calls today"
          value={d.calls.today}
          sub={`${d.calls.this_week} this week`}
          icon={PhoneCall}
        />
        <StatCard
          label="Recovery rate"
          value={`${d.outcomes.recovery_rate_percent}%`}
          sub={`${d.outcomes.promise_to_pay} promises secured`}
          icon={TrendingUp}
          trend={{ value: 12, label: 'wow' }}
        />
        <StatCard
          label="Avg call duration"
          value={formatDuration(d.calls.avg_duration_seconds)}
          sub={`${d.calls.completed} completed`}
          icon={Clock}
        />
      </div>

      {/* Outcome breakdown — full-width strip */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <p className="section-title">Outcomes this week</p>
            <p className="section-subtitle">Distribution of call outcomes across {totalOutcomes.toLocaleString('en-IN')} calls</p>
          </div>
          <Link href="/analytics" className="text-[12px] font-medium text-text-sub-600 hover:text-text-strong-950">
            View analytics →
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { key: 'promise_to_pay', icon: CheckCircle2,  count: d.outcomes.promise_to_pay },
            { key: 'already_paid',   icon: Smile,         count: d.outcomes.already_paid },
            { key: 'escalated',      icon: AlertTriangle, count: d.outcomes.escalated },
            { key: 'refused',        icon: PhoneOff,      count: d.outcomes.refused },
          ].map(item => {
            const Icon = item.icon
            const pct = Math.round((item.count / totalOutcomes) * 100)
            const color = OUTCOME_COLORS[item.key]
            return (
              <div key={item.key} className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-md flex items-center justify-center shrink-0" style={{ backgroundColor: `${color}1A` }}>
                  <Icon size={14} strokeWidth={1.75} style={{ color }} />
                </div>
                <div className="min-w-0">
                  <p className="text-[12px] text-text-sub-600 font-medium">{OUTCOME_LABELS[item.key]}</p>
                  <p className="font-display text-[22px] leading-none mt-1 tabular text-text-strong-950">{item.count}</p>
                  <p className="text-[10.5px] text-text-soft-400 mt-1 tabular">{pct}% of total</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">

        {/* Calls by day — area */}
        <div className="card p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="section-title">Call volume</p>
              <p className="section-subtitle">Last 7 days</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={byDay} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="callGrad" x1="0" y1="0" x2="0" y2="1">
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
              <Area type="monotone" dataKey="count" stroke="#1FC16B" strokeWidth={2} fill="url(#callGrad)" name="Calls" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Outcomes donut */}
        <div className="card p-6">
          <p className="section-title">Outcomes mix</p>
          <p className="section-subtitle">By call result</p>

          {outcomes.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-text-soft-400 text-sm">
              <PhoneCall size={26} className="mb-2 opacity-30" />
              No data yet
            </div>
          ) : (
            <>
              <div className="relative mt-2">
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie data={outcomes} dataKey="count" nameKey="outcome" cx="50%" cy="50%" outerRadius={70} innerRadius={50} paddingAngle={2}>
                      {outcomes.map((o, i) => (
                        <Cell key={i} fill={OUTCOME_COLORS[o.outcome] || '#CACFD8'} stroke="none" />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v, n) => [v, OUTCOME_LABELS[String(n)] || String(n).replace(/_/g, ' ')]}
                      contentStyle={{
                        borderRadius: 10,
                        border: '1px solid #E1E4EA',
                        fontSize: 12,
                        padding: '6px 10px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <p className="font-display text-[24px] leading-none tabular text-text-strong-950">{totalOutcomes}</p>
                  <p className="text-[10px] uppercase tracking-wider text-text-soft-400 mt-1">total</p>
                </div>
              </div>

              <div className="mt-4 space-y-1.5">
                {outcomes.slice(0, 5).map(o => (
                  <div key={o.outcome} className="flex items-center justify-between text-[12px]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: OUTCOME_COLORS[o.outcome] || '#CACFD8' }} />
                      <span className="text-text-sub-600 truncate">{OUTCOME_LABELS[o.outcome] || o.outcome.replace(/_/g, ' ')}</span>
                    </div>
                    <span className="font-medium text-text-strong-950 tabular shrink-0">{o.count}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Sentiment — horizontal bars */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <p className="section-title">Borrower sentiment</p>
            <p className="section-subtitle">Inferred from call transcripts</p>
          </div>
        </div>
        {sentiment.length === 0 ? (
          <div className="text-center py-8 text-text-soft-400 text-sm">No sentiment data yet</div>
        ) : (
          <div className="space-y-3">
            {sentiment.map(s => {
              const total = sentiment.reduce((a, b) => a + b.count, 0)
              const pct = Math.round((s.count / total) * 100)
              const color = SENTIMENT_COLORS[s.sentiment] || '#99A0AE'
              return (
                <div key={s.sentiment} className="flex items-center gap-4">
                  <div className="w-24 shrink-0">
                    <p className="text-[12px] font-medium text-text-strong-950 capitalize">{s.sentiment}</p>
                  </div>
                  <div className="flex-1 h-2 rounded-full bg-bg-weak-50 overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
                  </div>
                  <div className="w-20 shrink-0 text-right">
                    <span className="text-[13px] font-medium text-text-strong-950 tabular">{s.count}</span>
                    <span className="text-[11px] text-text-soft-400 tabular ml-1.5">{pct}%</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
