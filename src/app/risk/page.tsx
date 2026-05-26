'use client'
import { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import { Activity, TrendingUp, AlertTriangle, Search, Download, ChevronRight, Phone } from 'lucide-react'
import { getCustomers, type Customer } from '@/lib/api'
import { analyzeRisk, type RiskAnalysis } from '@/lib/mocks/risk'
import { useToast } from '@/lib/toast'
import { formatCurrency, riskColor, cn } from '@/lib/utils'
import { toCsv, download } from '@/lib/csv'

export default function RiskPage() {
  const { showError } = useToast()
  const [customers, setCustomers] = useState<Customer[]>([])
  const [search, setSearch] = useState('')
  const [bandFilter, setBandFilter] = useState<'all' | RiskAnalysis['band']>('all')
  const [loading, setLoading] = useState(true)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  useEffect(() => {
    getCustomers(0, 200)
      .then(setCustomers)
      .catch(showError)
      .finally(() => setLoading(false))
  }, [])

  const scored = useMemo(() => {
    return customers
      .map(c => ({ customer: c, analysis: analyzeRisk(c) }))
      .sort((a, b) => b.analysis.score - a.analysis.score)
  }, [customers])

  const filtered = useMemo(() => {
    return scored.filter(({ customer, analysis }) => {
      if (bandFilter !== 'all' && analysis.band !== bandFilter) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        return customer.name.toLowerCase().includes(q) ||
          customer.phone.includes(search) ||
          customer.loan_account_number.toLowerCase().includes(q)
      }
      return true
    })
  }, [scored, bandFilter, search])

  const top50 = filtered.slice(0, 50)
  const distribution = useMemo(() => ({
    critical: scored.filter(s => s.analysis.band === 'critical').length,
    high: scored.filter(s => s.analysis.band === 'high').length,
    medium: scored.filter(s => s.analysis.band === 'medium').length,
    low: scored.filter(s => s.analysis.band === 'low').length,
  }), [scored])

  const exportCsv = () => {
    const rows = filtered.map(({ customer, analysis }) => ({
      customer_id: customer.id,
      name: customer.name,
      phone: customer.phone,
      loan_account: customer.loan_account_number,
      outstanding: customer.outstanding_amount,
      dpd: customer.days_past_due,
      risk_score: analysis.score,
      risk_band: analysis.band,
      recommendation: analysis.recommendation,
    }))
    download(`risk-scores-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows))
  }

  const selected = selectedId ? filtered.find(s => s.customer.id === selectedId) : null

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <Activity size={24} className="text-rose-500" />
            Predictive risk scoring
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Composite risk model — DPD, outstanding, call history, sentiment trend. Higher score = higher delinquency risk.
          </p>
        </div>
        <button onClick={exportCsv} disabled={filtered.length === 0} className="btn-secondary disabled:opacity-50">
          <Download size={14} /> Export CSV
        </button>
      </div>

      {/* Distribution */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {(['critical', 'high', 'medium', 'low'] as const).map(b => (
          <button
            key={b}
            onClick={() => setBandFilter(bandFilter === b ? 'all' : b)}
            className={cn(
              'card p-4 text-left transition-all',
              bandFilter === b && 'ring-2 ring-brand-500'
            )}
          >
            <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">{b}</p>
            <p className={cn('text-2xl font-display font-bold mt-1', riskColor(b).split(' ')[0])}>{distribution[b]}</p>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* List */}
        <div className="lg:col-span-2 card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Top {Math.min(50, filtered.length)} riskiest borrowers
            </h2>
            <div className="relative w-60">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search…"
                className="input pl-9 py-2 text-sm"
              />
            </div>
          </div>
          {loading ? (
            <div className="p-10 text-center text-sm text-slate-400">Computing risk scores…</div>
          ) : top50.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-400">No customers match.</div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {top50.map(({ customer, analysis }, idx) => (
                <button
                  key={customer.id}
                  onClick={() => setSelectedId(customer.id)}
                  className={cn(
                    'w-full flex items-center gap-4 px-5 py-3 text-left transition-colors',
                    selectedId === customer.id ? 'bg-brand-50 dark:bg-brand-950/30' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  )}
                >
                  <div className="text-slate-400 font-mono text-xs w-6 text-right">{idx + 1}</div>
                  <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-600 dark:text-slate-300">
                    {customer.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{customer.name}</p>
                    <p className="text-xs text-slate-400 font-mono truncate">{customer.loan_account_number} · {customer.days_past_due}d DPD · {formatCurrency(customer.outstanding_amount)}</p>
                  </div>
                  <div className="text-right">
                    <p className={cn('text-base font-display font-bold tabular-nums', riskColor(analysis.band).split(' ')[0])}>{analysis.score}</p>
                    <span className={cn('badge text-[9px] uppercase tracking-wider', riskColor(analysis.band))}>{analysis.band}</span>
                  </div>
                  <ChevronRight size={14} className="text-slate-300" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Detail */}
        <div className="card p-5 sticky top-24 self-start">
          {selected ? (
            <>
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs uppercase tracking-widest text-slate-400 font-semibold">Risk drill-down</p>
                <span className={cn('badge', riskColor(selected.analysis.band))}>{selected.analysis.band}</span>
              </div>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">{selected.customer.name}</h3>
              <p className="text-xs text-slate-400 font-mono mt-0.5">{selected.customer.loan_account_number}</p>

              <div className="my-4 flex items-end gap-3">
                <p className="text-5xl font-display font-bold tabular-nums" style={{ color: selected.analysis.band === 'critical' ? '#dc2626' : selected.analysis.band === 'high' ? '#d97706' : selected.analysis.band === 'medium' ? '#0c8fe7' : '#10b981' }}>
                  {selected.analysis.score}
                </p>
                <p className="text-sm text-slate-400 mb-2">/100</p>
              </div>

              <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-2">Contributing factors</p>
              <div className="space-y-2">
                {selected.analysis.factors.map(f => (
                  <div key={f.label}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-600 dark:text-slate-300">{f.label}</span>
                      <span className="font-bold tabular-nums text-slate-900 dark:text-white">+{Math.round(f.contribution)}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-brand-400 to-rose-500"
                        style={{ width: `${Math.min(100, Math.round(f.contribution * 2.5))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 p-3 rounded-xl bg-brand-50 dark:bg-brand-950/40">
                <p className="text-[10px] uppercase tracking-wider text-brand-600 dark:text-brand-400 font-semibold mb-1">Recommendation</p>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{selected.analysis.recommendation}</p>
              </div>

              <Link href={`/customers/${selected.customer.id}`} className="btn-primary w-full justify-center mt-4 text-sm">
                <Phone size={13} /> Open customer
              </Link>
            </>
          ) : (
            <div className="text-center py-12 text-slate-400">
              <AlertTriangle size={24} className="mx-auto mb-3 opacity-30" />
              <p className="text-sm">Pick a borrower to see contributing factors</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
