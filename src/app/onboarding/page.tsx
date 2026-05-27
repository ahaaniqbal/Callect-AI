'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Building2, Languages, Bot, ShieldCheck, Users, Check, Plus, X, Sparkles } from 'lucide-react'
import StepShell from '@/components/onboarding/StepShell'
import { useOrg } from '@/lib/org'
import { useAuth } from '@/lib/auth'
import { useToast } from '@/lib/toast'
import { cn } from '@/lib/utils'

const LANGUAGES = [
  { code: 'hi-IN', label: 'Hindi', flag: '🇮🇳' },
  { code: 'en-IN', label: 'English', flag: '🇬🇧' },
  { code: 'ta-IN', label: 'Tamil', flag: '🇮🇳' },
  { code: 'te-IN', label: 'Telugu', flag: '🇮🇳' },
  { code: 'mr-IN', label: 'Marathi', flag: '🇮🇳' },
  { code: 'bn-IN', label: 'Bengali', flag: '🇮🇳' },
  { code: 'gu-IN', label: 'Gujarati', flag: '🇮🇳' },
  { code: 'kn-IN', label: 'Kannada', flag: '🇮🇳' },
  { code: 'ml-IN', label: 'Malayalam', flag: '🇮🇳' },
]

const AGENTS = [
  { id: 'priya', name: 'Priya', lang: 'hi-IN', tone: 'Empathetic', color: 'from-rose-400 to-rose-600' },
  { id: 'anjali', name: 'Anjali', lang: 'ta-IN', tone: 'Friendly', color: 'from-amber-400 to-amber-600' },
  { id: 'kavya', name: 'Kavya', lang: 'te-IN', tone: 'Professional', color: 'from-emerald-400 to-emerald-600' },
  { id: 'rhea', name: 'Rhea', lang: 'en-IN', tone: 'Assertive', color: 'from-brand-400 to-brand-600' },
  { id: 'meera', name: 'Meera', lang: 'mr-IN', tone: 'Warm', color: 'from-purple-400 to-purple-600' },
  { id: 'aditi', name: 'Aditi', lang: 'bn-IN', tone: 'Calm', color: 'from-cyan-400 to-cyan-600' },
]

const STEPS = ['Bank profile', 'Languages', 'Pick agent', 'Compliance', 'Invite team']

export default function OnboardingPage() {
  const router = useRouter()
  const { session } = useAuth()
  const { currentOrg, updateCurrentOrg } = useOrg()
  const { showToast } = useToast()
  const [step, setStep] = useState(1)

  // Step 1: profile
  const [bankName, setBankName] = useState('')
  const [timezone, setTimezone] = useState('Asia/Kolkata')
  // Step 2: languages
  const [languages, setLanguages] = useState<string[]>(['hi-IN', 'en-IN'])
  // Step 3: agent
  const [agent, setAgent] = useState('priya')
  // Step 4: compliance
  const [callStart, setCallStart] = useState('08:00')
  const [callEnd, setCallEnd] = useState('19:00')
  const [maxCalls, setMaxCalls] = useState(3)
  const [requireConsent, setRequireConsent] = useState(true)
  // Step 5: invites
  const [invites, setInvites] = useState<string[]>([''])

  useEffect(() => {
    if (currentOrg) setBankName(currentOrg.name)
  }, [currentOrg])

  useEffect(() => {
    const match = window.location.hash.match(/step=(\d)/)
    if (match) setStep(Math.min(STEPS.length, Math.max(1, parseInt(match[1], 10))))
  }, [])

  useEffect(() => {
    window.history.replaceState(null, '', `#step=${step}`)
  }, [step])

  const next = () => {
    if (step === 1) updateCurrentOrg({ name: bankName, timezone })
    if (step < STEPS.length) {
      setStep(s => s + 1)
    } else {
      finish()
    }
  }

  const back = () => setStep(s => Math.max(1, s - 1))

  const finish = () => {
    updateCurrentOrg({
      name: bankName,
      timezone,
      default_language: languages[0] || 'hi-IN',
      onboarded: true,
    })
    // Persist onboarding selections for later
    try {
      const orgId = currentOrg?.id
      if (orgId) {
        window.localStorage.setItem(`lr_onboarding_${orgId}`, JSON.stringify({
          languages, agent, callStart, callEnd, maxCalls, requireConsent,
          invitedEmails: invites.filter(Boolean),
          completedAt: new Date().toISOString(),
        }))
      }
    } catch {}
    showToast('Setup complete!', 'success', 'Your AI recovery dashboard is ready.')
    router.replace('/')
  }

  // Step content
  let body: React.ReactNode = null

  if (step === 1) {
    body = (
      <div className="space-y-5">
        <div className="card p-6 flex items-start gap-4">
          <div className="w-11 h-11 rounded-xl bg-brand-50 dark:bg-brand-950/40 flex items-center justify-center">
            <Building2 size={20} className="text-brand-500" />
          </div>
          <div className="flex-1 space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide mb-1.5 block">Bank / NBFC name</label>
              <input className="input" value={bankName} onChange={e => setBankName(e.target.value)} placeholder="Acme Finance Ltd" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide mb-1.5 block">Timezone</label>
              <select className="input" value={timezone} onChange={e => setTimezone(e.target.value)}>
                <option value="Asia/Kolkata">India Standard Time (IST)</option>
                <option value="Asia/Dubai">Gulf Standard Time (GST)</option>
                <option value="UTC">UTC</option>
              </select>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              We&apos;ll use your timezone to enforce RBI-mandated calling hours (8 AM – 7 PM local).
            </p>
          </div>
        </div>
      </div>
    )
  } else if (step === 2) {
    const toggle = (code: string) => {
      setLanguages(prev => prev.includes(code) ? prev.filter(l => l !== code) : [...prev, code])
    }
    body = (
      <div>
        <p className="text-[13px] text-text-sub-600 mb-4">
          Pick the languages your AI agents should call in. You can always add more later.
        </p>
        <div className="grid grid-cols-3 gap-3">
          {LANGUAGES.map(l => {
            const on = languages.includes(l.code)
            return (
              <button
                key={l.code}
                type="button"
                onClick={() => toggle(l.code)}
                className={cn(
                  'card p-4 text-left transition-all',
                  on ? 'border-text-strong-950 bg-bg-weak-50' : 'hover:bg-bg-weak-50'
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xl leading-none">{l.flag}</span>
                  {on && <Check size={13} className="text-primary-base" strokeWidth={2.5} />}
                </div>
                <p className="text-[13px] font-medium mt-3 text-text-strong-950">{l.label}</p>
                <p className="text-[10px] font-mono text-text-soft-400 mt-0.5">{l.code}</p>
              </button>
            )
          })}
        </div>
      </div>
    )
  } else if (step === 3) {
    body = (
      <div>
        <p className="text-[13px] text-text-sub-600 mb-4">
          Choose the default AI agent voice. Each has a unique tone calibrated for collections.
        </p>
        <div className="grid grid-cols-3 gap-3">
          {AGENTS.map(a => {
            const on = agent === a.id
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => setAgent(a.id)}
                className={cn(
                  'card p-4 text-left transition-all',
                  on ? 'border-text-strong-950 bg-bg-weak-50' : 'hover:bg-bg-weak-50'
                )}
              >
                <div className="flex items-center justify-between">
                  <div className={cn(
                    'w-10 h-10 rounded-md flex items-center justify-center font-display text-[16px]',
                    on ? 'bg-primary-base text-white' : 'bg-primary-lighter text-primary-darker'
                  )}>
                    {a.name[0]}
                  </div>
                  {on && <Check size={13} className="text-primary-base" strokeWidth={2.5} />}
                </div>
                <p className="text-[13px] font-medium mt-3 text-text-strong-950">{a.name}</p>
                <p className="text-[11px] text-text-soft-400 mt-0.5">{a.tone} · {a.lang}</p>
              </button>
            )
          })}
        </div>
      </div>
    )
  } else if (step === 4) {
    body = (
      <div className="space-y-3">
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <ShieldCheck size={14} className="text-text-sub-600" strokeWidth={1.75} />
            <p className="text-[13px] font-medium text-text-strong-950">RBI compliance defaults</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-medium text-text-strong-950 mb-1.5 block">Call window start</label>
              <input type="time" className="input" value={callStart} onChange={e => setCallStart(e.target.value)} />
            </div>
            <div>
              <label className="text-[11px] font-medium text-text-strong-950 mb-1.5 block">Call window end</label>
              <input type="time" className="input" value={callEnd} onChange={e => setCallEnd(e.target.value)} />
            </div>
          </div>
          <p className="text-[11px] text-text-soft-400 mt-3">RBI mandates calls only between 8 AM and 7 PM IST.</p>
        </div>

        <div className="card p-5">
          <label className="text-[11px] font-medium text-text-strong-950 mb-3 block">Max calls per borrower per day</label>
          <input type="range" min={1} max={3} value={maxCalls} onChange={e => setMaxCalls(parseInt(e.target.value))} className="w-full accent-primary-base" />
          <div className="flex justify-between text-[11px] text-text-soft-400 mt-2 tabular">
            <span>1 call</span>
            <span className="font-semibold text-text-strong-950 tabular">{maxCalls} {maxCalls === 1 ? 'call' : 'calls'}/day</span>
            <span>3 calls (RBI max)</span>
          </div>
        </div>

        <label className="card p-5 flex items-center justify-between cursor-pointer hover:bg-bg-weak-50 transition-colors">
          <div>
            <p className="text-[13px] font-medium text-text-strong-950">Require borrower consent</p>
            <p className="text-[11px] text-text-soft-400 mt-1">Block calls to customers who haven&apos;t given digital consent.</p>
          </div>
          <input type="checkbox" checked={requireConsent} onChange={e => setRequireConsent(e.target.checked)} className="w-4 h-4 accent-primary-base" />
        </label>
      </div>
    )
  } else if (step === 5) {
    body = (
      <div>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
          Invite your collections team. They&apos;ll get login credentials and the appropriate role. (Optional — skip for now if you want.)
        </p>
        <div className="space-y-2">
          {invites.map((email, i) => (
            <div key={i} className="flex gap-2">
              <input
                type="email"
                className="input flex-1"
                placeholder="teammate@bank.com"
                value={email}
                onChange={e => setInvites(prev => prev.map((v, idx) => idx === i ? e.target.value : v))}
              />
              <button
                type="button"
                onClick={() => setInvites(prev => prev.filter((_, idx) => idx !== i))}
                className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-400 hover:text-rose-500 transition-colors"
                title="Remove"
              >
                <X size={15} />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setInvites(prev => [...prev, ''])}
            className="btn-secondary"
          >
            <Plus size={14} /> Add another
          </button>
        </div>

        <div className="mt-6 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 flex gap-3">
          <Sparkles size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          <p className="text-xs text-emerald-700 dark:text-emerald-300">
            You&apos;re almost done! Click <strong>Launch dashboard</strong> below to enter your fully-configured recovery platform.
          </p>
        </div>
      </div>
    )
  }

  const stepIcon = [<Building2 key={1} size={20} />, <Languages key={2} size={20} />, <Bot key={3} size={20} />, <ShieldCheck key={4} size={20} />, <Users key={5} size={20} />][step - 1]
  const stepTitles = ['Tell us about your bank', 'Choose languages', 'Pick your AI agent', 'Compliance defaults', 'Invite your team']
  const stepSubtitles = [
    'A few details so we can personalize your dashboard.',
    'Our AI calls borrowers in the language they prefer.',
    'Each voice is tuned for empathetic, professional collections.',
    'Pre-configured for RBI — adjust to your policy.',
    `Almost done, ${session?.user.name?.split(' ')[0] || 'there'}.`,
  ]

  return (
    <StepShell
      step={step}
      totalSteps={STEPS.length}
      stepLabels={STEPS}
      title={stepTitles[step - 1]}
      subtitle={stepSubtitles[step - 1]}
      onBack={step > 1 ? back : undefined}
      onNext={next}
      nextLabel={step === STEPS.length ? 'Launch dashboard' : 'Continue'}
      nextDisabled={step === 1 ? !bankName : step === 2 ? languages.length === 0 : false}
    >
      <div className="flex items-center gap-2 text-brand-500 mb-4 opacity-70">{stepIcon}</div>
      {body}
    </StepShell>
  )
}
