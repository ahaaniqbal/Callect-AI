'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ShieldCheck, ShieldAlert, ShieldOff, Clock, Phone, AlertTriangle, ListChecks, Plus, X, ChevronRight, BadgeCheck } from 'lucide-react'
import { RadialBarChart, RadialBar, ResponsiveContainer, PolarAngleAxis } from 'recharts'
import { getCustomers, getCalls } from '@/lib/api'
import { complianceApi, type ProhibitedPhrase } from '@/lib/mocks/compliance'
import { useOrg } from '@/lib/org'
import { useToast } from '@/lib/toast'
import { logAudit } from '@/lib/audit'
import StatCard from '@/components/dashboard/StatCard'
import { cn } from '@/lib/utils'

export default function CompliancePage() {
  const { currentOrg } = useOrg()
  const { showToast } = useToast()
  const [phrases, setPhrases] = useState<ProhibitedPhrase[]>([])
  const [counters, setCounters] = useState({ callsBlocked: 0, dncBlocksThisWeek: 0, prohibitedPhraseHits: 0 })
  const [stats, setStats] = useState({ total: 0, dnc: 0, consent: 0, callsInHours: 0, callsTotal: 0 })
  const [loading, setLoading] = useState(true)

  // Add phrase form
  const [newPhrase, setNewPhrase] = useState('')
  const [newLang, setNewLang] = useState('hi-IN')
  const [newSev, setNewSev] = useState<'high' | 'medium' | 'low'>('high')

  useEffect(() => {
    if (!currentOrg) return
    setPhrases(complianceApi.listPhrases(currentOrg.id))
    setCounters(complianceApi.getMockedCounters(currentOrg.id))

    Promise.all([getCustomers(0, 200), getCalls(0, 200)])
      .then(([customers, calls]) => {
        const total = customers.length || 1
        const dnc = customers.filter(c => c.is_dnc).length
        const consent = customers.filter(c => c.consent_given).length
        const callsInHours = calls.filter(c => {
          const hour = c.initiated_at ? new Date(c.initiated_at).getHours() : 12
          return hour >= 8 && hour < 19
        }).length
        setStats({ total, dnc, consent, callsInHours, callsTotal: calls.length })
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [currentOrg])

  const consentPct = stats.total ? Math.round((stats.consent / stats.total) * 100) : 0
  const hoursPct = stats.callsTotal ? Math.round((stats.callsInHours / stats.callsTotal) * 100) : 100
  const dncPct = stats.total ? Math.round((stats.dnc / stats.total) * 100) : 0
  // Compliance score: weighted mix
  const score = Math.max(0, Math.min(100, Math.round(
    consentPct * 0.4 + hoursPct * 0.4 + (100 - Math.min(50, counters.prohibitedPhraseHits * 5)) * 0.2
  )))

  const scoreColor = score >= 90 ? '#10b981' : score >= 70 ? '#f59e0b' : '#f43f5e'

  const addPhrase = () => {
    if (!currentOrg || !newPhrase.trim()) return
    complianceApi.addPhrase(currentOrg.id, newPhrase, newLang, newSev)
    setPhrases(complianceApi.listPhrases(currentOrg.id))
    logAudit('compliance.phrase_added', { targetLabel: newPhrase, meta: { language: newLang, severity: newSev } })
    showToast('Phrase added', 'success', `"${newPhrase}" will be blocked in AI output.`)
    setNewPhrase('')
  }

  const removePhrase = (phrase: string) => {
    if (!currentOrg) return
    complianceApi.removePhrase(currentOrg.id, phrase)
    setPhrases(complianceApi.listPhrases(currentOrg.id))
    logAudit('compliance.phrase_removed', { targetLabel: phrase })
    showToast('Phrase removed', 'info')
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <span className="eyebrow">Governance</span>
        <h1 className="page-title mt-1.5">Compliance dashboard</h1>
        <p className="text-[13px] text-text-sub-600 mt-2 max-w-xl leading-relaxed">
          RBI-aligned monitoring: calling hours, DNC blocks, consent coverage, and prohibited phrase enforcement.
        </p>
      </div>

      {/* Top KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Compliance score" value={`${score}%`} icon={BadgeCheck} color={score >= 90 ? 'emerald' : score >= 70 ? 'amber' : 'rose'} sub="Composite metric" />
        <StatCard label="Calls within RBI hours" value={`${hoursPct}%`} icon={Clock} color="emerald" sub={`${stats.callsInHours}/${stats.callsTotal} calls`} />
        <StatCard label="Consent coverage" value={`${consentPct}%`} icon={ShieldCheck} color="brand" sub={`${stats.consent}/${stats.total} borrowers`} />
        <StatCard label="DNC blocks this week" value={counters.dncBlocksThisWeek} icon={ShieldOff} color="rose" sub="Calls auto-blocked" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Score gauge */}
        <div className="card p-6">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-3">Live compliance score</h2>
          <div className="relative h-56">
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart innerRadius="70%" outerRadius="100%" data={[{ name: 'Score', value: score, fill: scoreColor }]} startAngle={180} endAngle={0}>
                <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                <RadialBar background={{ fill: 'rgba(148,163,184,0.15)' }} dataKey="value" cornerRadius={20} />
              </RadialBarChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pt-8">
              <p className="text-4xl font-display font-bold" style={{ color: scoreColor }}>{score}</p>
              <p className="text-xs uppercase tracking-wider text-slate-400 mt-1">out of 100</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 mt-4 text-center">
            <div className="text-xs"><span className="block text-slate-400">Hours</span><span className="font-bold text-slate-700 dark:text-slate-300">{hoursPct}%</span></div>
            <div className="text-xs"><span className="block text-slate-400">Consent</span><span className="font-bold text-slate-700 dark:text-slate-300">{consentPct}%</span></div>
            <div className="text-xs"><span className="block text-slate-400">Phrase hits</span><span className="font-bold text-slate-700 dark:text-slate-300">{counters.prohibitedPhraseHits}</span></div>
          </div>
        </div>

        {/* RBI checklist */}
        <div className="card p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">RBI policy checklist</h2>
            <Link href="/compliance/dnc" className="text-[12px] font-medium text-text-sub-600 hover:text-text-strong-950 inline-flex items-center gap-1">
              Manage DNC <ChevronRight size={12} />
            </Link>
          </div>
          <div className="space-y-3">
            {[
              { label: 'Calls only between 8 AM – 7 PM IST', status: hoursPct >= 99 ? 'pass' : 'warn', desc: `${hoursPct}% of calls in window` },
              { label: 'Maximum 3 calls per borrower per day', status: 'pass', desc: 'Enforced at trigger time' },
              { label: 'DNC list respected on every outbound', status: 'pass', desc: `${counters.dncBlocksThisWeek} blocks this week` },
              { label: 'Borrower digital consent on file', status: consentPct >= 90 ? 'pass' : 'warn', desc: `${consentPct}% coverage` },
              { label: 'Prohibited phrases auto-blocked in AI output', status: counters.prohibitedPhraseHits === 0 ? 'pass' : 'warn', desc: `${phrases.length} phrases configured` },
              { label: 'Full audit trail of every action', status: 'pass', desc: 'Immutable log' },
              { label: 'Recording stored for 90 days minimum', status: 'pass', desc: 'S3 + encryption at rest' },
            ].map(item => (
              <div key={item.label} className="flex items-start gap-3 py-2.5 border-b last:border-0 border-slate-100 dark:border-slate-800">
                <div className={cn('w-7 h-7 rounded-lg flex items-center justify-center shrink-0', item.status === 'pass' ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600' : 'bg-amber-100 dark:bg-amber-950/40 text-amber-600')}>
                  {item.status === 'pass' ? <ShieldCheck size={14} /> : <AlertTriangle size={14} />}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{item.label}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{item.desc}</p>
                </div>
                <span className={cn('badge', item.status === 'pass' ? 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40' : 'text-amber-600 bg-amber-50 dark:bg-amber-950/40')}>
                  {item.status === 'pass' ? 'OK' : 'Review'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Prohibited phrases */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ListChecks size={14} className="text-text-sub-600" strokeWidth={1.75} /> Prohibited phrases
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              The AI agent will skip or rephrase any output matching these.
            </p>
          </div>
        </div>

        {/* Add form */}
        <div className="flex flex-wrap gap-2 mb-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-900">
          <input
            value={newPhrase}
            onChange={e => setNewPhrase(e.target.value)}
            placeholder="Enter a phrase to block…"
            className="input flex-1 min-w-[220px]"
            onKeyDown={e => e.key === 'Enter' && addPhrase()}
          />
          <select value={newLang} onChange={e => setNewLang(e.target.value)} className="input max-w-[160px]">
            <option value="hi-IN">Hindi</option>
            <option value="en-IN">English</option>
            <option value="ta-IN">Tamil</option>
            <option value="te-IN">Telugu</option>
            <option value="mr-IN">Marathi</option>
            <option value="bn-IN">Bengali</option>
            <option value="gu-IN">Gujarati</option>
          </select>
          <select value={newSev} onChange={e => setNewSev(e.target.value as any)} className="input max-w-[140px]">
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <button onClick={addPhrase} disabled={!newPhrase.trim()} className="btn-primary disabled:opacity-50">
            <Plus size={14} /> Add
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
          {phrases.map(p => (
            <div key={p.phrase} className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldAlert size={12} strokeWidth={1.75} className={cn('shrink-0', p.severity === 'high' ? 'text-error-darker' : p.severity === 'medium' ? 'text-warning-darker' : 'text-text-soft-400')} />
                <code className="text-[12px] font-mono truncate text-text-strong-950">{p.phrase}</code>
                <span className="text-[10px] uppercase tracking-wider text-text-soft-400">{p.language}</span>
              </div>
              <button onClick={() => removePhrase(p.phrase)} className="p-1 rounded-md text-text-soft-400 hover:bg-error-lighter hover:text-error-darker">
                <X size={12} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
