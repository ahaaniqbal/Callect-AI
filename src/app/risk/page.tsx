'use client'
import { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import { AlertTriangle, Search, Download, ChevronRight, Phone, ArrowRight } from 'lucide-react'
import { getCustomers, type Customer } from '@/lib/api'
import { analyzeRisk, type RiskAnalysis } from '@/lib/mocks/risk'
import { useToast } from '@/lib/toast'
import { formatCurrency, cn } from '@/lib/utils'
import { toCsv, download } from '@/lib/csv'

const BAND_COLOR: Record<RiskAnalysis['band'], { text: string; bg: string; bar: string; ring: string }> = {
  critical: { text: 'text-error-darker',   bg: 'bg-error-lighter',   bar: 'bg-error-base',   ring: '#FB3748' },
  high:     { text: 'text-warning-darker', bg: 'bg-warning-lighter', bar: 'bg-warning-base', ring: '#F17B2C' },
  medium:   { text: 'text-text-sub-600',   bg: 'bg-bg-weak-50',      bar: 'bg-text-soft-400', ring: '#99A0AE' },
  low:      { text: 'text-success-darker', bg: 'bg-success-lighter', bar: 'bg-success-base', ring: '#1FC16B' },
}

export default function RiskPage() {
  const { showError } = useToast()
  const [customers, setCustomers] = useState<Customer[]>([])
  const [search, setSearch] = useState('')
  const [bandFilter, setBandFilter] = useState<'all' | RiskAnalysis['band']>('all')
  const [loading, setLoading] = useState(true)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  useEffect(() => {
    getCustomers(0, 200).then(setCustomers).catch(showError).finally(() => setLoading(false))
  }, [])

  const scored = useMemo(() => customers
    .map(c => ({ customer: c, analysis: analyzeRisk(c) }))
    .sort((a, b) => b.analysis.score - a.analysis.score), [customers])

  const filtered = useMemo(() => scored.filter(({ customer, analysis }) => {
    if (bandFilter !== 'all' && analysis.band !== bandFilter) return false
    if (search.trim()) {
      const q = search.toLowerCase()
      return customer.name.toLowerCase().includes(q) ||
        customer.phone.includes(search) ||
        customer.loan_account_number.toLowerCase().includes(q)
    }
    return true
  }), [scored, bandFilter, search])

  const top50 = filtered.slice(0, 50)
  const distribution = useMemo(() => ({
    critical: scored.filter(s => s.analysis.band === 'critical').length,
    high:     scored.filter(s => s.analysis.band === 'high').length,
    medium:   scored.filter(s => s.analysis.band === 'medium').length,
    low:      scored.filter(s => s.analysis.band === 'low').length,
  }), [scored])

  const exportCsv = () => {
    const rows = filtered.map(({ customer, analysis }) => ({
      customer_id: customer.id, name: customer.name, phone: customer.phone,
      loan_account: customer.loan_account_number,
      outstanding: customer.outstanding_amount, dpd: customer.days_past_due,
      risk_score: analysis.score, risk_band: analysis.band,
      recommendation: analysis.recommendation,
    }))
    download(`risk-scores-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows))
  }

  const selected = selectedId ? filtered.find(s => s.customer.id === selectedId) : null

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <span className="eyebrow">Insights</span>
          <h1 className="page-title mt-1.5">Predictive risk scoring</h1>
          <p className="text-[13px] text-text-sub-600 mt-2 max-w-xl leading-relaxed">
            Composite risk model — DPD, outstanding, prior calls, sentiment trend. Higher score = higher delinquency risk.
          </p>
        </div>
        <button onClick={exportCsv} disabled={filtered.length === 0} className="btn-secondary disabled:opacity-50">
          <Download size={13} /> Export CSV
        </button>
      </div>

      {/* Distribution */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {(['critical', 'high', 'medium', 'low'] as const).map(b => {
          const isActive = bandFilter === b
          const c = BAND_COLOR[b]
          return (
            <button
              key={b}
              onClick={() => setBandFilter(bandFilter === b ? 'all' : b)}
              className={cn(
                'card p-4 text-left transition-all hover:shadow-regular',
                isActive && 'border-text-strong-950'
              )}
            >
              <div className="flex items-center gap-2 mb-1.5">
                <span className={cn('w-1.5 h-1.5 rounded-full', c.bar)} />
                <p className="text-[10.5px] uppercase tracking-wider text-text-soft-400 font-medium">{b}</p>
              </div>
              <p className="font-display text-[28px] leading-none text-text-strong-950 tabular mt-2">{distribution[b]}</p>
              <p className="text-[11px] text-text-soft-400 mt-2 tabular">borrowers</p>
            </button>
          )
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* List */}
        <div className="lg:col-span-2 card overflow-hidden">
          <div className="px-5 py-4 border-b border-stroke-soft-200 flex items-center justify-between gap-3">
            <div>
              <p className="section-title">Top {Math.min(50, filtered.length)} riskiest borrowers</p>
              <p className="section-subtitle">Sorted by composite risk score</p>
            </div>
            <div className="relative w-56">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-soft-400" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search…"
                className="input pl-9 !h-9 text-[12px]"
              />
            </div>
          </div>
          {loading ? (
            <div className="p-10 text-center text-[12px] text-text-soft-400">Computing risk scores…</div>
          ) : top50.length === 0 ? (
            <div className="p-10 text-center text-[12px] text-text-soft-400">No customers match.</div>
          ) : (
            <div className="divide-y divide-stroke-soft-200">
              {top50.map(({ customer, analysis }, idx) => {
                const c = BAND_COLOR[analysis.band]
                const isSelected = selectedId === customer.id
                return (
                  <button
                    key={customer.id}
                    onClick={() => setSelectedId(customer.id)}
                    className={cn(
                      'w-full flex items-center gap-3 px-5 py-3 text-left transition-colors',
                      isSelected ? 'bg-bg-weak-50' : 'hover:bg-bg-weak-50'
                    )}
                  >
                    <div className="text-text-soft-400 font-mono text-[11px] w-5 text-right tabular">{idx + 1}</div>
                    <div className="w-9 h-9 rounded-md bg-bg-weak-50 flex items-center justify-center text-[12px] font-semibold text-text-strong-950">
                      {customer.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-medium text-text-strong-950 truncate">{customer.name}</p>
                      <p className="text-[11px] text-text-soft-400 font-mono truncate mt-0.5">
                        {customer.loan_account_number} · {customer.days_past_due}d DPD · {formatCurrency(customer.outstanding_amount)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <p className="font-display text-[20px] leading-none text-text-strong-950 tabular">{analysis.score}</p>
                        <p className={cn('text-[10px] uppercase tracking-wider font-medium mt-1', c.text)}>{analysis.band}</p>
                      </div>
                      <ChevronRight size={13} className={cn('transition-colors', isSelected ? 'text-text-strong-950' : 'text-text-disabled-300')} />
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Detail */}
        <div className="card p-5 sticky top-24 self-start">
          {selected ? (
            <>
              <div className="flex items-center justify-between mb-2">
                <span className="eyebrow">Drill-down</span>
                <span className={cn('badge', BAND_COLOR[selected.analysis.band].bg, BAND_COLOR[selected.analysis.band].text, 'border-transparent')}>
                  {selected.analysis.band}
                </span>
              </div>
              <h3 className="text-[16px] font-medium text-text-strong-950 leading-tight">{selected.customer.name}</h3>
              <p className="text-[11px] text-text-soft-400 font-mono mt-0.5">{selected.customer.loan_account_number}</p>

              <div className="my-5 flex items-baseline gap-2.5">
                <p className="font-display text-[56px] leading-none tabular" style={{ color: BAND_COLOR[selected.analysis.band].ring }}>
                  {selected.analysis.score}
                </p>
                <p className="text-[13px] text-text-soft-400 tabular">/ 100</p>
              </div>

              <p className="section-label mb-3">Contributing factors</p>
              <div className="space-y-2.5">
                {selected.analysis.factors.map(f => {
                  const w = Math.min(100, Math.round(f.contribution * 2.5))
                  return (
                    <div key={f.label}>
                      <div className="flex justify-between text-[11.5px] mb-1.5">
                        <span className="text-text-sub-600">{f.label}</span>
                        <span className="font-medium tabular text-text-strong-950">+{Math.round(f.contribution)}</span>
                      </div>
                      <div className="h-1 rounded-full bg-bg-weak-50 overflow-hidden">
                        <div className={cn('h-full rounded-full transition-all', BAND_COLOR[selected.analysis.band].bar)} style={{ width: `${w}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="mt-5 p-3 rounded-md bg-bg-weak-50">
                <p className="section-label mb-1.5">Recommendation</p>
                <p className="text-[12px] text-text-strong-950 leading-relaxed">{selected.analysis.recommendation}</p>
              </div>

              <Link href={`/customers/${selected.customer.id}`} className="btn-primary w-full mt-4">
                <Phone size={12} /> Open customer
                <ArrowRight size={12} />
              </Link>
            </>
          ) : (
            <div className="text-center py-12">
              <AlertTriangle size={22} className="mx-auto mb-3 text-text-soft-400 opacity-50" />
              <p className="text-[12px] text-text-soft-400">Pick a borrower to see contributing factors</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
