'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Beaker, TrendingUp, Save, Award, AlertTriangle } from 'lucide-react'
import { campaignsApi, type Campaign, type ABTest } from '@/lib/mocks/campaigns'
import { useOrg } from '@/lib/org'
import { useToast } from '@/lib/toast'
import { uid } from '@/lib/mocks/db'
import { cn } from '@/lib/utils'

// Two-proportion z-test for conversion rate comparison
function zTest(callsA: number, convA: number, callsB: number, convB: number) {
  if (callsA === 0 || callsB === 0) return { z: 0, p: 1, significant: false, lift: 0 }
  const pA = convA / callsA
  const pB = convB / callsB
  const pPool = (convA + convB) / (callsA + callsB)
  const se = Math.sqrt(pPool * (1 - pPool) * (1 / callsA + 1 / callsB))
  const z = se ? (pB - pA) / se : 0
  // Two-tailed p-value approximation via error function
  const p = 2 * (1 - normalCdf(Math.abs(z)))
  const lift = pA ? ((pB - pA) / pA) * 100 : 0
  return { z, p, significant: p < 0.05, lift }
}

// Abramowitz & Stegun approximation of normal CDF
function normalCdf(x: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(x))
  const d = 0.3989423 * Math.exp(-x * x / 2)
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))))
  return x > 0 ? 1 - p : p
}

export default function AbTestPage() {
  const params = useParams<{ id: string }>()
  const { currentOrg } = useOrg()
  const { showToast } = useToast()
  const [campaign, setCampaign] = useState<Campaign | null>(null)
  const [test, setTest] = useState<ABTest | null>(null)

  useEffect(() => {
    if (!currentOrg || !params?.id) return
    const c = campaignsApi.get(currentOrg.id, params.id)
    setCampaign(c || null)
    const existing = campaignsApi.getAbTest(currentOrg.id, params.id)
    if (existing) {
      setTest(existing)
    } else if (c) {
      setTest({
        id: uid('ab'),
        campaignId: c.id,
        scriptA: { name: 'Original (control)', body: 'Namaste {{name}} ji, Priya bol rahi hoon. Aapka EMI pending hai. Aaj pay karenge?' },
        scriptB: { name: 'Variant',           body: 'Hello {{name}}, just a quick check — your EMI is due. Can I help you set up payment now?' },
        splitPercent: 50,
        callsA: 0,
        callsB: 0,
        conversionsA: 0,
        conversionsB: 0,
        createdAt: new Date().toISOString(),
      })
    }
  }, [currentOrg, params?.id])

  if (!campaign || !test) return null

  const result = zTest(test.callsA, test.conversionsA, test.callsB, test.conversionsB)
  const rateA = test.callsA ? (test.conversionsA / test.callsA) * 100 : 0
  const rateB = test.callsB ? (test.conversionsB / test.callsB) * 100 : 0
  const winner = test.callsA > 0 && test.callsB > 0 ? (rateB > rateA ? 'B' : 'A') : null

  const save = () => {
    if (!currentOrg) return
    campaignsApi.saveAbTest(currentOrg.id, test)
    showToast('A/B test saved', 'success')
  }

  const simulate = () => {
    // Add realistic data
    setTest({
      ...test,
      callsA: 87,
      callsB: 89,
      conversionsA: 32,
      conversionsB: 41,
    })
    showToast('Simulated 14 days of data', 'info', 'Refresh to view results.')
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <Link href={`/campaigns/${campaign.id}`} className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft size={14} /> Back to campaign
      </Link>

      <div>
        <h1 className="page-title flex items-center gap-2">
          <Beaker size={24} className="text-purple-500" />
          A/B test
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Run two script variants in parallel — find the wording that converts.
        </p>
      </div>

      {/* Variants */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {(['A', 'B'] as const).map(v => {
          const script = v === 'A' ? test.scriptA : test.scriptB
          const calls = v === 'A' ? test.callsA : test.callsB
          const conv = v === 'A' ? test.conversionsA : test.conversionsB
          const rate = v === 'A' ? rateA : rateB
          const isWinner = winner === v
          return (
            <div key={v} className={cn('card p-5', isWinner && 'ring-2 ring-emerald-500')}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center font-display font-bold text-white', v === 'A' ? 'bg-brand-500' : 'bg-purple-500')}>
                    {v}
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wider text-slate-400 font-semibold">Variant {v}</p>
                    <p className="font-semibold text-sm text-slate-900 dark:text-white">{script.name}</p>
                  </div>
                </div>
                {isWinner && (
                  <span className="badge text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 gap-1">
                    <Award size={11} /> Winner
                  </span>
                )}
              </div>

              <input
                value={script.name}
                onChange={e => setTest(t => t && (v === 'A'
                  ? { ...t, scriptA: { ...t.scriptA, name: e.target.value } }
                  : { ...t, scriptB: { ...t.scriptB, name: e.target.value } }))}
                className="input text-sm mb-2"
                placeholder="Script name"
              />
              <textarea
                value={script.body}
                onChange={e => setTest(t => t && (v === 'A'
                  ? { ...t, scriptA: { ...t.scriptA, body: e.target.value } }
                  : { ...t, scriptB: { ...t.scriptB, body: e.target.value } }))}
                rows={4}
                className="input text-sm font-mono leading-relaxed"
              />

              <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-400">Calls</p>
                  <p className="text-xl font-display font-bold text-slate-900 dark:text-white">{calls}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-400">Conversions</p>
                  <p className="text-xl font-display font-bold text-slate-900 dark:text-white">{conv}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-400">Rate</p>
                  <p className={cn('text-xl font-display font-bold', isWinner ? 'text-emerald-600' : 'text-slate-900 dark:text-white')}>{rate.toFixed(1)}%</p>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Split control */}
      <div className="card p-5">
        <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-2 block">Traffic split (A / B)</label>
        <input
          type="range"
          min={10}
          max={90}
          value={test.splitPercent}
          onChange={e => setTest(t => t && { ...t, splitPercent: Number(e.target.value) })}
          className="w-full accent-brand-500"
        />
        <div className="flex justify-between text-xs mt-2">
          <span className="text-brand-600 font-bold">{test.splitPercent}% → A</span>
          <span className="text-purple-600 font-bold">{100 - test.splitPercent}% → B</span>
        </div>
      </div>

      {/* Results */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <TrendingUp size={18} className="text-emerald-500" /> Statistical result
          </h2>
          {test.callsA === 0 && test.callsB === 0 && (
            <button onClick={simulate} className="btn-secondary text-sm">Generate sample data</button>
          )}
        </div>

        {test.callsA + test.callsB < 30 ? (
          <div className="flex gap-3 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900">
            <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-700 dark:text-amber-300">Not enough data yet</p>
              <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                Run at least 30 calls per variant to compute a meaningful test. Currently have {test.callsA + test.callsB}.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 rounded-xl bg-slate-50 dark:bg-slate-900">
              <p className="text-xs uppercase tracking-wider text-slate-400">Lift (B vs A)</p>
              <p className={cn('text-3xl font-display font-bold mt-1', result.lift >= 0 ? 'text-emerald-600' : 'text-rose-600')}>
                {result.lift >= 0 ? '+' : ''}{result.lift.toFixed(1)}%
              </p>
            </div>
            <div className="text-center p-4 rounded-xl bg-slate-50 dark:bg-slate-900">
              <p className="text-xs uppercase tracking-wider text-slate-400">Z-score</p>
              <p className="text-3xl font-display font-bold text-slate-900 dark:text-white mt-1 tabular-nums">{result.z.toFixed(2)}</p>
            </div>
            <div className="text-center p-4 rounded-xl bg-slate-50 dark:bg-slate-900">
              <p className="text-xs uppercase tracking-wider text-slate-400">p-value</p>
              <p className={cn('text-3xl font-display font-bold mt-1 tabular-nums', result.significant ? 'text-emerald-600' : 'text-amber-600')}>
                {result.p < 0.001 ? '<0.001' : result.p.toFixed(3)}
              </p>
            </div>
            <div className="md:col-span-3 p-4 rounded-xl border bg-gradient-to-r from-slate-50 to-white dark:from-slate-900 dark:to-slate-950 border-slate-200 dark:border-slate-800">
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                {result.significant
                  ? `✅ Variant ${rateB > rateA ? 'B' : 'A'} is statistically significantly better (p < 0.05).`
                  : '⚖️ The difference is not yet statistically significant — keep running.'}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <button onClick={save} className="btn-primary">
          <Save size={14} /> Save A/B test
        </button>
      </div>
    </div>
  )
}
