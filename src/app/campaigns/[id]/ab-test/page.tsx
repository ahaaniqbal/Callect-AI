'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Save, Award, AlertTriangle, TrendingUp, TrendingDown, Sparkles } from 'lucide-react'
import { campaignsApi, type Campaign, type ABTest } from '@/lib/mocks/campaigns'
import { useOrg } from '@/lib/org'
import { useToast } from '@/lib/toast'
import { uid } from '@/lib/mocks/db'
import { cn } from '@/lib/utils'

function zTest(callsA: number, convA: number, callsB: number, convB: number) {
  if (callsA === 0 || callsB === 0) return { z: 0, p: 1, significant: false, lift: 0 }
  const pA = convA / callsA
  const pB = convB / callsB
  const pPool = (convA + convB) / (callsA + callsB)
  const se = Math.sqrt(pPool * (1 - pPool) * (1 / callsA + 1 / callsB))
  const z = se ? (pB - pA) / se : 0
  const p = 2 * (1 - normalCdf(Math.abs(z)))
  const lift = pA ? ((pB - pA) / pA) * 100 : 0
  return { z, p, significant: p < 0.05, lift }
}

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
        scriptB: { name: 'Variant',            body: 'Hello {{name}}, just a quick check — your EMI is due. Can I help you set up payment now?' },
        splitPercent: 50,
        callsA: 0, callsB: 0, conversionsA: 0, conversionsB: 0,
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
    setTest({ ...test, callsA: 87, callsB: 89, conversionsA: 32, conversionsB: 41 })
    showToast('Simulated 14 days of data', 'info')
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <Link href={`/campaigns/${campaign.id}`} className="inline-flex items-center gap-1.5 text-[12px] text-text-sub-600 hover:text-text-strong-950">
        <ArrowLeft size={12} /> Back to campaign
      </Link>

      <div>
        <span className="eyebrow">Experiment</span>
        <h1 className="page-title mt-1.5">A/B test</h1>
        <p className="text-[13px] text-text-sub-600 mt-2 max-w-xl">
          Run two script variants in parallel — find the wording that converts.
        </p>
      </div>

      {/* Variants */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {(['A', 'B'] as const).map(v => {
          const script = v === 'A' ? test.scriptA : test.scriptB
          const calls = v === 'A' ? test.callsA : test.callsB
          const conv = v === 'A' ? test.conversionsA : test.conversionsB
          const rate = v === 'A' ? rateA : rateB
          const isWinner = winner === v
          return (
            <div key={v} className={cn('card p-5 transition-all', isWinner && 'border-success-base shadow-regular')}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className={cn(
                    'w-9 h-9 rounded-md flex items-center justify-center font-display text-[16px]',
                    isWinner ? 'bg-success-base text-white' : 'bg-bg-weak-50 text-text-strong-950'
                  )}>
                    {v}
                  </div>
                  <div>
                    <p className="eyebrow">Variant {v}</p>
                    <p className="text-[13px] font-medium text-text-strong-950 mt-0.5">{script.name}</p>
                  </div>
                </div>
                {isWinner && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-success-lighter text-success-darker text-[10.5px] uppercase tracking-wider font-medium">
                    <Award size={10} /> Winner
                  </span>
                )}
              </div>

              <input
                value={script.name}
                onChange={e => setTest(t => t && (v === 'A'
                  ? { ...t, scriptA: { ...t.scriptA, name: e.target.value } }
                  : { ...t, scriptB: { ...t.scriptB, name: e.target.value } }))}
                className="input text-[12.5px] mb-2"
                placeholder="Script name"
              />
              <textarea
                value={script.body}
                onChange={e => setTest(t => t && (v === 'A'
                  ? { ...t, scriptA: { ...t.scriptA, body: e.target.value } }
                  : { ...t, scriptB: { ...t.scriptB, body: e.target.value } }))}
                rows={4}
                className="input text-[12.5px] font-mono leading-relaxed"
              />

              <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-stroke-soft-200">
                <div>
                  <p className="eyebrow">Calls</p>
                  <p className="font-display text-[22px] leading-none mt-1.5 tabular text-text-strong-950">{calls}</p>
                </div>
                <div>
                  <p className="eyebrow">Conversions</p>
                  <p className="font-display text-[22px] leading-none mt-1.5 tabular text-text-strong-950">{conv}</p>
                </div>
                <div>
                  <p className="eyebrow">Rate</p>
                  <p className={cn('font-display text-[22px] leading-none mt-1.5 tabular', isWinner ? 'text-success-darker' : 'text-text-strong-950')}>
                    {rate.toFixed(1)}%
                  </p>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Split control */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-3">
          <p className="section-title">Traffic split</p>
          <p className="text-[12px] text-text-sub-600 tabular">
            <span className="font-medium text-text-strong-950">{test.splitPercent}%</span> → A · <span className="font-medium text-text-strong-950">{100 - test.splitPercent}%</span> → B
          </p>
        </div>
        <input
          type="range"
          min={10}
          max={90}
          value={test.splitPercent}
          onChange={e => setTest(t => t && { ...t, splitPercent: Number(e.target.value) })}
          className="w-full accent-primary-base"
        />
      </div>

      {/* Results */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <p className="section-title">Statistical result</p>
            <p className="section-subtitle">Two-proportion z-test against conversion rate</p>
          </div>
          {test.callsA === 0 && test.callsB === 0 && (
            <button onClick={simulate} className="btn-secondary">
              <Sparkles size={13} /> Generate sample data
            </button>
          )}
        </div>

        {test.callsA + test.callsB < 30 ? (
          <div className="flex gap-3 p-4 rounded-md bg-warning-lighter border border-warning-light/40">
            <AlertTriangle size={14} className="text-warning-darker shrink-0 mt-0.5" />
            <div>
              <p className="text-[13px] font-medium text-warning-darker">Not enough data yet</p>
              <p className="text-[12px] text-warning-darker/80 mt-0.5">
                Run at least 30 calls per variant to compute a meaningful test. Currently have {test.callsA + test.callsB}.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded-md bg-bg-weak-50 p-4">
              <div className="flex items-center justify-between">
                <p className="eyebrow">Lift (B vs A)</p>
                {result.lift >= 0
                  ? <TrendingUp size={12} className="text-success-darker" />
                  : <TrendingDown size={12} className="text-error-darker" />}
              </div>
              <p className={cn('font-display text-[36px] leading-none mt-3 tabular', result.lift >= 0 ? 'text-success-darker' : 'text-error-darker')}>
                {result.lift >= 0 ? '+' : ''}{result.lift.toFixed(1)}%
              </p>
            </div>
            <div className="rounded-md bg-bg-weak-50 p-4">
              <p className="eyebrow">Z-score</p>
              <p className="font-display text-[36px] leading-none mt-3 tabular text-text-strong-950">{result.z.toFixed(2)}</p>
            </div>
            <div className="rounded-md bg-bg-weak-50 p-4">
              <p className="eyebrow">p-value</p>
              <p className={cn('font-display text-[36px] leading-none mt-3 tabular', result.significant ? 'text-success-darker' : 'text-warning-darker')}>
                {result.p < 0.001 ? '<0.001' : result.p.toFixed(3)}
              </p>
            </div>
            <div className={cn(
              'md:col-span-3 rounded-md p-4 flex items-center gap-3',
              result.significant ? 'bg-success-lighter' : 'bg-bg-weak-50'
            )}>
              {result.significant
                ? <Award size={14} className="text-success-darker shrink-0" />
                : <AlertTriangle size={14} className="text-text-sub-600 shrink-0" />}
              <p className={cn('text-[12.5px] font-medium', result.significant ? 'text-success-darker' : 'text-text-strong-950')}>
                {result.significant
                  ? `Variant ${rateB > rateA ? 'B' : 'A'} is statistically significantly better (p < 0.05).`
                  : 'The difference is not yet statistically significant — keep running.'}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <button onClick={save} className="btn-primary">
          <Save size={13} /> Save A/B test
        </button>
      </div>
    </div>
  )
}
