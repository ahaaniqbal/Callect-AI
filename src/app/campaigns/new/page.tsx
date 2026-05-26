'use client'
import { useState, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Users, Bot, CalendarClock, FileCheck, Check } from 'lucide-react'
import StepShell from '@/components/onboarding/StepShell'
import { campaignsApi } from '@/lib/mocks/campaigns'
import { agentsApi, type Agent } from '@/lib/mocks/agents'
import { getCustomers, type Customer } from '@/lib/api'
import { useOrg } from '@/lib/org'
import { useToast } from '@/lib/toast'
import { logAudit } from '@/lib/audit'
import { formatCurrency, cn } from '@/lib/utils'

const RISK_OPTS = ['low', 'medium', 'high', 'critical'] as const
const LANG_OPTS = [
  { code: 'hi-IN', label: 'Hindi' },
  { code: 'en-IN', label: 'English' },
  { code: 'ta-IN', label: 'Tamil' },
  { code: 'te-IN', label: 'Telugu' },
  { code: 'mr-IN', label: 'Marathi' },
  { code: 'bn-IN', label: 'Bengali' },
  { code: 'gu-IN', label: 'Gujarati' },
]
const STEPS = ['Cohort', 'Agent & script', 'Schedule', 'Review']

export default function NewCampaignPage() {
  const { currentOrg } = useOrg()
  const { showToast } = useToast()
  const router = useRouter()
  const [step, setStep] = useState(1)

  // Cohort
  const [riskLevels, setRiskLevels] = useState<typeof RISK_OPTS[number][]>(['medium', 'high'])
  const [dpdMin, setDpdMin] = useState(30)
  const [dpdMax, setDpdMax] = useState(90)
  const [outstandingMin, setOutstandingMin] = useState(5000)
  const [outstandingMax, setOutstandingMax] = useState(200000)
  const [languages, setLanguages] = useState<string[]>(['hi-IN'])

  // Agent
  const [agents, setAgents] = useState<Agent[]>([])
  const [agentId, setAgentId] = useState('')
  const [scriptName, setScriptName] = useState('Default friendly script')

  // Schedule
  const [name, setName] = useState('')
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10))
  const [endDate, setEndDate] = useState(new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10))
  const [callStart, setCallStart] = useState('10:00')
  const [callEnd, setCallEnd] = useState('18:00')
  const [maxPerDay, setMaxPerDay] = useState(2)

  // Customers (for cohort size estimate)
  const [customers, setCustomers] = useState<Customer[]>([])

  useEffect(() => {
    if (!currentOrg) return
    const list = agentsApi.list(currentOrg.id).filter(a => a.active)
    setAgents(list)
    if (list[0]) setAgentId(list[0].id)
  }, [currentOrg])

  useEffect(() => {
    getCustomers(0, 200).then(setCustomers).catch(() => {})
  }, [])

  const matchedBorrowers = useMemo(() => {
    return customers.filter(c =>
      riskLevels.includes(c.risk_level) &&
      c.days_past_due >= dpdMin && c.days_past_due <= dpdMax &&
      c.outstanding_amount >= outstandingMin && c.outstanding_amount <= outstandingMax &&
      languages.includes(c.language_preference) &&
      !c.is_dnc
    )
  }, [customers, riskLevels, dpdMin, dpdMax, outstandingMin, outstandingMax, languages])

  const toggle = <T extends string>(arr: T[], v: T) => arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v]

  const next = () => {
    if (step < STEPS.length) {
      setStep(s => s + 1)
    } else {
      finalize()
    }
  }
  const back = () => setStep(s => Math.max(1, s - 1))

  const finalize = () => {
    if (!currentOrg) return
    const c = campaignsApi.create(currentOrg.id, {
      name: name || `Campaign · ${new Date().toLocaleDateString('en-IN')}`,
      status: 'running',
      cohort: { riskLevels, dpdMin, dpdMax, outstandingMin, outstandingMax, languages },
      agentId,
      scriptName,
      startDate: new Date(startDate).toISOString(),
      endDate: new Date(endDate).toISOString(),
      callWindowStart: callStart,
      callWindowEnd: callEnd,
      maxCallsPerDay: maxPerDay,
      borrowersInCohort: matchedBorrowers.length,
    })
    logAudit('campaign.created', { target: c.id, targetLabel: c.name, meta: { cohort: c.cohort, agentId } })
    logAudit('campaign.started', { target: c.id, targetLabel: c.name })
    showToast('Campaign launched!', 'success', `${matchedBorrowers.length} borrowers queued.`)
    router.replace(`/campaigns/${c.id}`)
  }

  let body: React.ReactNode = null

  if (step === 1) {
    body = (
      <div className="space-y-5">
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-3">
            <Users size={15} className="text-brand-500" />
            <p className="font-semibold text-sm text-slate-900 dark:text-white">Risk profile</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {RISK_OPTS.map(r => (
              <button
                key={r}
                onClick={() => setRiskLevels(p => toggle(p, r))}
                className={cn(
                  'rounded-xl px-3 py-2.5 text-sm font-medium capitalize transition-all',
                  riskLevels.includes(r)
                    ? 'bg-brand-500 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                )}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="card p-5 grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide mb-1.5 block">Days past due (min)</label>
            <input type="number" value={dpdMin} onChange={e => setDpdMin(Number(e.target.value))} className="input text-sm" />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide mb-1.5 block">Days past due (max)</label>
            <input type="number" value={dpdMax} onChange={e => setDpdMax(Number(e.target.value))} className="input text-sm" />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide mb-1.5 block">Outstanding (min ₹)</label>
            <input type="number" value={outstandingMin} onChange={e => setOutstandingMin(Number(e.target.value))} className="input text-sm" />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide mb-1.5 block">Outstanding (max ₹)</label>
            <input type="number" value={outstandingMax} onChange={e => setOutstandingMax(Number(e.target.value))} className="input text-sm" />
          </div>
        </div>

        <div className="card p-5">
          <p className="font-semibold text-sm text-slate-900 dark:text-white mb-3">Languages</p>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {LANG_OPTS.map(l => (
              <button
                key={l.code}
                onClick={() => setLanguages(p => toggle(p, l.code))}
                className={cn(
                  'rounded-xl px-3 py-2 text-sm font-medium transition-all',
                  languages.includes(l.code)
                    ? 'bg-brand-500 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                )}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        <div className="card p-5 bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-widest font-semibold text-emerald-700 dark:text-emerald-300">Matching borrowers</p>
              <p className="text-3xl font-display font-bold text-emerald-700 dark:text-emerald-300 mt-1">{matchedBorrowers.length}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-emerald-600 dark:text-emerald-400">Total outstanding</p>
              <p className="text-lg font-display font-bold text-emerald-700 dark:text-emerald-300 mt-0.5">
                {formatCurrency(matchedBorrowers.reduce((s, c) => s + c.outstanding_amount, 0))}
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  } else if (step === 2) {
    body = (
      <div className="space-y-5">
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-3">
            <Bot size={15} className="text-brand-500" />
            <p className="font-semibold text-sm text-slate-900 dark:text-white">Pick an AI agent</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {agents.map(a => (
              <button
                key={a.id}
                onClick={() => setAgentId(a.id)}
                className={cn(
                  'card p-3 text-left transition-all',
                  agentId === a.id ? 'ring-2 ring-brand-500 border-brand-500' : 'hover:border-slate-300'
                )}
              >
                <div className="flex items-center gap-3">
                  <div className={cn('w-10 h-10 rounded-full bg-gradient-to-br flex items-center justify-center text-white font-bold text-sm', a.color)}>
                    {a.name[0]}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">{a.name}</p>
                    <p className="text-[11px] text-slate-400 truncate">{a.flag} {a.language_label} · {a.tone}</p>
                  </div>
                </div>
                <p className="text-[10px] text-emerald-600 font-semibold mt-2 uppercase tracking-wider">{a.successRate}% success</p>
              </button>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide mb-1.5 block">Script variant name</label>
          <input value={scriptName} onChange={e => setScriptName(e.target.value)} className="input text-sm" placeholder="e.g. Friendly opener · v3" />
          <p className="text-xs text-slate-400 mt-2">Identifier for this script revision. You can A/B test against another later.</p>
        </div>
      </div>
    )
  } else if (step === 3) {
    body = (
      <div className="space-y-5">
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-3">
            <CalendarClock size={15} className="text-brand-500" />
            <p className="font-semibold text-sm text-slate-900 dark:text-white">Campaign window</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide mb-1.5 block">Start date</label>
              <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="input text-sm" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide mb-1.5 block">End date</label>
              <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="input text-sm" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide mb-1.5 block">Daily call window starts</label>
              <input type="time" value={callStart} onChange={e => setCallStart(e.target.value)} className="input text-sm" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide mb-1.5 block">Daily call window ends</label>
              <input type="time" value={callEnd} onChange={e => setCallEnd(e.target.value)} className="input text-sm" />
            </div>
          </div>
        </div>

        <div className="card p-5">
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide mb-2 block">Max calls per borrower per day (RBI max: 3)</label>
          <input type="range" min={1} max={3} value={maxPerDay} onChange={e => setMaxPerDay(Number(e.target.value))} className="w-full accent-brand-500" />
          <div className="flex justify-between text-xs text-slate-400 mt-2">
            <span>1 call</span>
            <span className="font-bold text-brand-500">{maxPerDay} calls/day</span>
            <span>3 calls</span>
          </div>
        </div>

        <div className="card p-5">
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide mb-1.5 block">Campaign name</label>
          <input value={name} onChange={e => setName(e.target.value)} className="input text-sm" placeholder={`e.g. ${dpdMin} DPD · ${languages.join('+')} · ${agents.find(a => a.id === agentId)?.tone || 'AI'} tone`} />
        </div>
      </div>
    )
  } else if (step === 4) {
    const agent = agents.find(a => a.id === agentId)
    body = (
      <div className="space-y-5">
        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4">
            <FileCheck size={16} className="text-emerald-500" />
            <p className="font-display font-bold text-base text-slate-900 dark:text-white">Ready to launch</p>
          </div>

          <div className="space-y-3 text-sm">
            {[
              ['Cohort size', `${matchedBorrowers.length} borrowers`],
              ['Risk levels', riskLevels.join(', ')],
              ['DPD range', `${dpdMin} – ${dpdMax} days`],
              ['Outstanding', `${formatCurrency(outstandingMin)} – ${formatCurrency(outstandingMax)}`],
              ['Languages', languages.join(', ')],
              ['Agent', agent ? `${agent.name} (${agent.language_label})` : 'Not selected'],
              ['Script', scriptName],
              ['Window', `${startDate} → ${endDate}`],
              ['Call hours', `${callStart} – ${callEnd}`],
              ['Max/day', `${maxPerDay} per borrower`],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <span className="text-slate-400">{k}</span>
                <span className="font-medium text-slate-900 dark:text-white text-right max-w-[60%] truncate">{v}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-4 bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900 flex gap-3">
          <Check size={16} className="text-amber-600 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-700 dark:text-amber-300">
            This campaign will start calling matching borrowers within the configured window. You can pause or cancel anytime from the campaign detail page.
          </p>
        </div>
      </div>
    )
  }

  const titles = ['Define your cohort', 'Choose your AI agent', 'Schedule the campaign', 'Review & launch']
  const subs = [
    'Use filters to pick exactly which borrowers this campaign targets.',
    'Pick a voice and the script variant it will use.',
    'When should calls run? Stay within RBI hours.',
    'One last look before we send the AI agents to work.',
  ]

  return (
    <div className="relative">
      <Link href="/campaigns" className="absolute top-6 left-6 z-10 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft size={14} /> Cancel
      </Link>
      <StepShell
        step={step}
        totalSteps={STEPS.length}
        stepLabels={STEPS}
        title={titles[step - 1]}
        subtitle={subs[step - 1]}
        onBack={step > 1 ? back : undefined}
        onNext={next}
        nextLabel={step === STEPS.length ? 'Launch campaign' : 'Continue'}
        nextDisabled={
          (step === 1 && (riskLevels.length === 0 || languages.length === 0)) ||
          (step === 2 && !agentId)
        }
      >
        {body}
      </StepShell>
    </div>
  )
}
