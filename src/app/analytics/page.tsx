'use client'
import { useEffect, useState } from 'react'
import { getDashboard, getCallsByOutcome, getCallsByDay, getSentimentDist, DashboardData, OutcomeData, DayData, SentimentData } from '@/lib/api'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { TrendingUp, TrendingDown } from 'lucide-react'
import { cn } from '@/lib/utils'

const OUTCOME_COLORS: Record<string, string> = {
  promise_to_pay:     '#1FC16B',
  already_paid:       '#176C3F',
  refused:            '#FB3748',
  escalated:          '#F17B2C',
  callback_requested: '#335CFF',
  abusive:            '#710E21',
  incomplete:         '#CACFD8',
  not_reachable:      '#99A0AE',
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
  refused:            'Refused',
  escalated:          'Escalated',
  callback_requested: 'Callback',
  abusive:            'Abusive',
  incomplete:         'Incomplete',
  not_reachable:      'Unreachable',
}

const TOOLTIP_STYLE = {
  borderRadius: 10,
  border: '1px solid #E1E4EA',
  fontSize: 12,
  padding: '8px 10px',
  boxShadow: '0 6px 10px 0 rgba(14,18,27,0.06)',
}

export default function AnalyticsPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [outcomes, setOutcomes] = useState<OutcomeData[]>([])
  const [byDay30, setByDay30] = useState<DayData[]>([])
  const [sentiment, setSentiment] = useState<SentimentData[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([getDashboard(), getCallsByOutcome(), getCallsByDay(30), getSentimentDist()])
      .then(([d, o, d30, s]) => {
        setData(d); setOutcomes(o); setByDay30(d30); setSentiment(s)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  if (loading || !data) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-7 h-7 border-2 border-primary-base border-t-transparent rounded-full animate-spin" />
    </div>
  )

  const recoveryGood = data.outcomes.recovery_rate_percent >= 30
  const outcomeTotal = outcomes.reduce((s, x) => s + x.count, 0) || 1
  const sentimentTotal = sentiment.reduce((s, x) => s + x.count, 0) || 1

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <span className="eyebrow">Insights</span>
        <h1 className="page-title mt-1.5">Analytics</h1>
        <p className="text-[13px] text-text-sub-600 mt-2 max-w-lg">
          Performance metrics and trends across all recovery activity.
        </p>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Recovery rate', value: `${data.outcomes.recovery_rate_percent}%`, good: recoveryGood, sub: 'Promise to pay / total calls' },
          { label: 'Total calls',   value: data.calls.total,                          good: true, sub: `${data.calls.this_week} this week` },
          { label: 'Escalations',   value: data.outcomes.escalated,                   good: data.outcomes.escalated === 0, sub: 'Human handoff needed' },
          { label: 'Already paid',  value: data.outcomes.already_paid,                good: true, sub: 'Self-resolved before call' },
        ].map(k => (
          <div key={k.label} className="card p-4">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-medium text-text-sub-600">{k.label}</p>
              {k.good
                ? <TrendingUp size={13} className="text-success-darker" strokeWidth={1.75} />
                : <TrendingDown size={13} className="text-error-darker" strokeWidth={1.75} />}
            </div>
            <p className="font-display text-[32px] leading-none mt-3 tabular text-text-strong-950">{k.value}</p>
            <p className="text-[11px] text-text-soft-400 mt-2">{k.sub}</p>
          </div>
        ))}
      </div>

      {/* 30-day trend */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="section-title">Call volume</p>
            <p className="section-subtitle">Last 30 days</p>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart data={byDay30} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="aGrad30" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%"   stopColor="#1FC16B" stopOpacity={0.22} />
                <stop offset="100%" stopColor="#1FC16B" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#E1E4EA" vertical={false} />
            <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#99A0AE' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 10, fill: '#99A0AE' }} axisLine={false} tickLine={false} width={32} />
            <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ stroke: '#CACFD8', strokeWidth: 1 }} />
            <Area type="monotone" dataKey="count" stroke="#1FC16B" strokeWidth={2} fill="url(#aGrad30)" name="Calls" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Outcomes + Sentiment */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="card p-6">
          <p className="section-title">Outcomes breakdown</p>
          <p className="section-subtitle">All-time distribution</p>
          {outcomes.length === 0 ? (
            <div className="text-center py-12 text-text-soft-400 text-[13px]">No call outcomes yet</div>
          ) : (
            <>
              <div className="relative mt-4">
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={outcomes} dataKey="count" nameKey="outcome" cx="50%" cy="50%" outerRadius={80} innerRadius={56} paddingAngle={2}>
                      {outcomes.map((o, i) => <Cell key={i} fill={OUTCOME_COLORS[o.outcome] || '#CACFD8'} stroke="none" />)}
                    </Pie>
                    <Tooltip
                      formatter={(v, n) => [v, OUTCOME_LABELS[String(n)] || String(n).replace(/_/g, ' ')]}
                      contentStyle={TOOLTIP_STYLE}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <p className="font-display text-[28px] leading-none tabular text-text-strong-950">{outcomeTotal}</p>
                  <p className="text-[10px] uppercase tracking-wider text-text-soft-400 mt-1">total</p>
                </div>
              </div>
              <div className="mt-4 space-y-1.5">
                {outcomes.map(o => {
                  const pct = Math.round(o.count / outcomeTotal * 100)
                  return (
                    <div key={o.outcome} className="flex items-center gap-2 text-[12px]">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ background: OUTCOME_COLORS[o.outcome] || '#CACFD8' }} />
                      <span className="text-text-sub-600 flex-1">{OUTCOME_LABELS[o.outcome] || o.outcome.replace(/_/g, ' ')}</span>
                      <span className="font-medium text-text-strong-950 tabular">{o.count}</span>
                      <span className="text-text-soft-400 tabular w-10 text-right">{pct}%</span>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </div>

        <div className="card p-6">
          <p className="section-title">Customer sentiment</p>
          <p className="section-subtitle">Inferred from transcripts</p>
          {sentiment.length === 0 ? (
            <div className="text-center py-12 text-text-soft-400 text-[13px]">No sentiment data yet</div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={sentiment} margin={{ top: 12, right: 4, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E1E4EA" />
                  <XAxis dataKey="sentiment" tick={{ fontSize: 11, fill: '#99A0AE' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#99A0AE' }} axisLine={false} tickLine={false} width={32} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'rgba(225,228,234,0.4)' }} />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} name="Customers">
                    {sentiment.map((s, i) => <Cell key={i} fill={SENTIMENT_COLORS[s.sentiment] || '#99A0AE'} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <div className="mt-4 space-y-1.5">
                {sentiment.map(s => {
                  const pct = Math.round(s.count / sentimentTotal * 100)
                  return (
                    <div key={s.sentiment} className="flex items-center gap-2 text-[12px]">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ background: SENTIMENT_COLORS[s.sentiment] || '#99A0AE' }} />
                      <span className="text-text-sub-600 capitalize flex-1">{s.sentiment}</span>
                      <span className="font-medium text-text-strong-950 tabular">{s.count}</span>
                      <span className="text-text-soft-400 tabular w-10 text-right">{pct}%</span>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
