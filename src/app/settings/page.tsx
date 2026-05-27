'use client'
import { useState, useEffect, useCallback } from 'react'
import { Building2, PhoneCall, ShieldCheck, KeyRound, Check, X, AlertTriangle, ExternalLink } from 'lucide-react'
import { cn } from '@/lib/utils'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://loan-recovery-api.onrender.com'

interface Settings {
  bank_name: string
  bank_logo_url: string
  timezone: string
  human_agent_number: string
  max_calls_per_day: number
  call_start_hour: number
  call_end_hour: number
  default_language: string
  bypass_compliance: boolean
  prohibited_phrases: string[]
  razorpay_enabled: boolean
  whatsapp_enabled: boolean
}

interface ApiKeyStatus {
  groq: boolean
  sarvam: boolean
  twilio: boolean
  deepgram: boolean
  razorpay: boolean
}

const DEFAULT_SETTINGS: Settings = {
  bank_name: 'Faiz Finance Ltd',
  bank_logo_url: '',
  timezone: 'Asia/Kolkata',
  human_agent_number: '',
  max_calls_per_day: 3,
  call_start_hour: 8,
  call_end_hour: 19,
  default_language: 'hi',
  bypass_compliance: false,
  prohibited_phrases: ['dhamki', 'ghar aayenge', 'police', 'arrest'],
  razorpay_enabled: false,
  whatsapp_enabled: false,
}

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

const SECTIONS = [
  { id: 'bank',       label: 'Bank profile', icon: Building2 },
  { id: 'calls',      label: 'Call config',  icon: PhoneCall },
  { id: 'compliance', label: 'Compliance',   icon: ShieldCheck },
  { id: 'keys',       label: 'API keys',     icon: KeyRound },
] as const

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS)
  const [apiKeys, setApiKeys] = useState<ApiKeyStatus>({
    groq: false, sarvam: false, twilio: false, deepgram: false, razorpay: false,
  })
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const [loading, setLoading] = useState(true)
  const [newPhrase, setNewPhrase] = useState('')
  const [activeSection, setActiveSection] = useState<typeof SECTIONS[number]['id']>('bank')

  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/settings`)
      if (res.ok) {
        const data = await res.json()
        setSettings({ ...DEFAULT_SETTINGS, ...data.settings })
        setApiKeys(data.api_key_status || apiKeys)
      }
    } catch {
      const saved = localStorage.getItem('priyaai_settings')
      if (saved) setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(saved) })
    } finally {
      setLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => { fetchSettings() }, [fetchSettings])

  const handleSave = async () => {
    setSaveStatus('saving')
    try {
      const res = await fetch(`${API_URL}/api/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      })
      if (res.ok) {
        localStorage.setItem('priyaai_settings', JSON.stringify(settings))
        setSaveStatus('saved')
        setTimeout(() => setSaveStatus('idle'), 3000)
      } else throw new Error('API error')
    } catch {
      localStorage.setItem('priyaai_settings', JSON.stringify(settings))
      setSaveStatus('saved')
      setTimeout(() => setSaveStatus('idle'), 3000)
    }
  }

  const addPhrase = () => {
    const phrase = newPhrase.trim().toLowerCase()
    if (phrase && !settings.prohibited_phrases.includes(phrase)) {
      setSettings(s => ({ ...s, prohibited_phrases: [...s.prohibited_phrases, phrase] }))
      setNewPhrase('')
    }
  }

  const removePhrase = (phrase: string) => {
    setSettings(s => ({ ...s, prohibited_phrases: s.prohibited_phrases.filter(p => p !== phrase) }))
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-7 h-7 border-2 border-primary-base border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <span className="eyebrow">Account</span>
          <h1 className="page-title mt-1.5">Settings</h1>
          <p className="text-[13px] text-text-sub-600 mt-2">Configure your recovery platform.</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saveStatus === 'saving'}
          className={cn(
            'btn-primary disabled:opacity-50',
            saveStatus === 'saved' && '!bg-success-base hover:!bg-success-dark',
            saveStatus === 'error' && '!bg-error-base'
          )}
        >
          {saveStatus === 'saving' ? (
            <>
              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Saving…
            </>
          ) : saveStatus === 'saved' ? (
            <><Check size={13} /> Saved</>
          ) : saveStatus === 'error' ? (
            'Retry'
          ) : (
            'Save changes'
          )}
        </button>
      </div>

      <div className="flex gap-5 items-start">
        {/* Sidebar nav */}
        <nav className="w-52 shrink-0 sticky top-24">
          <div className="space-y-px">
            {SECTIONS.map(s => {
              const Icon = s.icon
              const active = activeSection === s.id
              return (
                <button
                  key={s.id}
                  onClick={() => setActiveSection(s.id)}
                  className={cn(
                    'w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] transition-colors',
                    active
                      ? 'bg-primary-lighter text-primary-darker font-medium'
                      : 'text-text-sub-600 hover:bg-bg-weak-50 hover:text-text-strong-950'
                  )}
                >
                  <Icon size={14} strokeWidth={1.75} className={active ? 'text-primary-base' : ''} />
                  {s.label}
                </button>
              )
            })}
          </div>
        </nav>

        {/* Content */}
        <div className="flex-1 space-y-3 min-w-0">
          {activeSection === 'bank' && (
            <Section title="Bank profile" description="Identity shown to borrowers during calls and in reports.">
              <Field label="Bank name">
                <input
                  type="text"
                  value={settings.bank_name}
                  onChange={e => setSettings(s => ({ ...s, bank_name: e.target.value }))}
                  placeholder="e.g. Faiz Finance Ltd"
                  className="input text-[13px]"
                />
              </Field>

              <Field label="Logo URL" hint="Shown on PDF reports (optional)">
                <input
                  type="url"
                  value={settings.bank_logo_url}
                  onChange={e => setSettings(s => ({ ...s, bank_logo_url: e.target.value }))}
                  placeholder="https://…"
                  className="input text-[13px]"
                />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Timezone">
                  <select
                    value={settings.timezone}
                    onChange={e => setSettings(s => ({ ...s, timezone: e.target.value }))}
                    className="input text-[13px]"
                  >
                    <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                    <option value="Asia/Dubai">Asia/Dubai (GST)</option>
                    <option value="UTC">UTC</option>
                  </select>
                </Field>

                <Field label="Default language">
                  <select
                    value={settings.default_language}
                    onChange={e => setSettings(s => ({ ...s, default_language: e.target.value }))}
                    className="input text-[13px]"
                  >
                    <option value="hi">Hindi</option>
                    <option value="en">English</option>
                    <option value="ta">Tamil</option>
                    <option value="te">Telugu</option>
                    <option value="mr">Marathi</option>
                    <option value="bn">Bengali</option>
                    <option value="gu">Gujarati</option>
                    <option value="kn">Kannada</option>
                  </select>
                </Field>
              </div>
            </Section>
          )}

          {activeSection === 'calls' && (
            <Section title="Call configuration" description="Control how the AI agent places and manages calls.">
              <Field label="Human agent number" hint="When borrower requests escalation, Twilio transfers here">
                <input
                  type="tel"
                  value={settings.human_agent_number}
                  onChange={e => setSettings(s => ({ ...s, human_agent_number: e.target.value }))}
                  placeholder="+919876543210"
                  className="input text-[13px]"
                />
              </Field>

              <Field label="Max calls per borrower per day" hint="RBI ceiling is 3">
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={1}
                    max={3}
                    step={1}
                    value={settings.max_calls_per_day}
                    onChange={e => setSettings(s => ({ ...s, max_calls_per_day: Number(e.target.value) }))}
                    className="flex-1 accent-primary-base"
                  />
                  <span className="text-[13px] font-medium tabular text-text-strong-950 w-6 text-center">
                    {settings.max_calls_per_day}
                  </span>
                </div>
              </Field>

              <Field label="Calling hours" hint="RBI mandates 08:00–19:00 IST">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 flex-1">
                    <label className="text-[11.5px] text-text-soft-400 w-8">Start</label>
                    <select
                      value={settings.call_start_hour}
                      onChange={e => setSettings(s => ({ ...s, call_start_hour: Number(e.target.value) }))}
                      className="input text-[13px] flex-1"
                    >
                      {Array.from({ length: 24 }, (_, i) => (
                        <option key={i} value={i}>{String(i).padStart(2, '0')}:00</option>
                      ))}
                    </select>
                  </div>
                  <span className="text-text-soft-400">→</span>
                  <div className="flex items-center gap-2 flex-1">
                    <label className="text-[11.5px] text-text-soft-400 w-8">End</label>
                    <select
                      value={settings.call_end_hour}
                      onChange={e => setSettings(s => ({ ...s, call_end_hour: Number(e.target.value) }))}
                      className="input text-[13px] flex-1"
                    >
                      {Array.from({ length: 24 }, (_, i) => (
                        <option key={i} value={i}>{String(i).padStart(2, '0')}:00</option>
                      ))}
                    </select>
                  </div>
                </div>
              </Field>

              <div className="border-t border-stroke-soft-200 pt-4 space-y-3">
                <Toggle
                  label="Razorpay payment links"
                  description="Send payment link via SMS after promise-to-pay detected"
                  checked={settings.razorpay_enabled}
                  onChange={v => setSettings(s => ({ ...s, razorpay_enabled: v }))}
                />
                <Toggle
                  label="WhatsApp follow-up"
                  description="Send WhatsApp message after call completion"
                  checked={settings.whatsapp_enabled}
                  onChange={v => setSettings(s => ({ ...s, whatsapp_enabled: v }))}
                />
              </div>
            </Section>
          )}

          {activeSection === 'compliance' && (
            <Section title="Compliance" description="RBI debt recovery guidelines enforcement.">
              <Toggle
                label="Bypass compliance checks"
                description="Disables time-of-day restriction and call limits — for testing only"
                checked={settings.bypass_compliance}
                onChange={v => setSettings(s => ({ ...s, bypass_compliance: v }))}
                danger
              />
              {settings.bypass_compliance && (
                <div className="flex items-start gap-2.5 p-3 rounded-md bg-warning-lighter border border-transparent">
                  <AlertTriangle size={13} className="text-warning-darker shrink-0 mt-0.5" />
                  <p className="text-[12px] text-warning-darker leading-relaxed">
                    Compliance bypass is ON. Disable before going live with real borrowers.
                  </p>
                </div>
              )}

              <Field label="Prohibited phrases" hint="Filtered from AI responses in real time">
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {settings.prohibited_phrases.length === 0 && (
                    <p className="text-[11.5px] text-text-soft-400 py-1">No phrases configured.</p>
                  )}
                  {settings.prohibited_phrases.map(phrase => (
                    <span
                      key={phrase}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-error-lighter text-error-darker text-[11.5px] border border-transparent"
                    >
                      <code className="font-mono">{phrase}</code>
                      <button
                        onClick={() => removePhrase(phrase)}
                        className="hover:opacity-70 ml-0.5"
                        aria-label={`Remove ${phrase}`}
                      >
                        <X size={11} strokeWidth={2.5} />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newPhrase}
                    onChange={e => setNewPhrase(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && addPhrase()}
                    placeholder="Add phrase and press Enter"
                    className="input flex-1 text-[13px]"
                  />
                  <button onClick={addPhrase} disabled={!newPhrase.trim()} className="btn-secondary disabled:opacity-50">
                    Add
                  </button>
                </div>
              </Field>
            </Section>
          )}

          {activeSection === 'keys' && (
            <Section
              title="API key status"
              description="Keys are configured via environment variables. This panel shows their status."
            >
              <div className="divide-y divide-stroke-soft-200">
                {[
                  { name: 'Groq (LLM)',     description: 'Llama 3.3 70B — AI conversation engine',     configured: apiKeys.groq,     envVar: 'GROQ_API_KEY' },
                  { name: 'Sarvam AI (TTS)',description: 'Hindi / Indian language text-to-speech',    configured: apiKeys.sarvam,   envVar: 'SARVAM_API_KEY' },
                  { name: 'Twilio',         description: 'Outbound voice calling',                    configured: apiKeys.twilio,   envVar: 'TWILIO_ACCOUNT_SID + TWILIO_AUTH_TOKEN' },
                  { name: 'Deepgram (STT)', description: 'Speech-to-text — required for live 2-way',  configured: apiKeys.deepgram, envVar: 'DEEPGRAM_API_KEY', warning: !apiKeys.deepgram },
                  { name: 'Razorpay',       description: 'Payment links via SMS after promise',       configured: apiKeys.razorpay, envVar: 'RAZORPAY_KEY_ID + RAZORPAY_KEY_SECRET' },
                ].map(k => (
                  <KeyRow key={k.name} {...k} />
                ))}
              </div>

              <div className="mt-5 p-4 rounded-md bg-bg-weak-50 text-[11.5px] text-text-sub-600 space-y-1">
                <p className="font-medium text-text-strong-950">How to update keys</p>
                <p>1. Go to your Render dashboard → Backend service</p>
                <p>2. Click <span className="font-medium text-text-strong-950">Environment</span> → edit the variable</p>
                <p>3. Render will auto-redeploy with the new key</p>
              </div>
            </Section>
          )}
        </div>
      </div>
    </div>
  )
}

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <div className="card p-6">
      <div className="mb-5 pb-4 border-b border-stroke-soft-200">
        <p className="section-title">{title}</p>
        <p className="section-subtitle">{description}</p>
      </div>
      <div className="space-y-5">{children}</div>
    </div>
  )
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[12px] font-medium text-text-strong-950 mb-1.5">
        {label}
        {hint && <span className="font-normal text-text-soft-400 ml-1.5">— {hint}</span>}
      </label>
      {children}
    </div>
  )
}

function Toggle({ label, description, checked, onChange, danger = false }: {
  label: string
  description: string
  checked: boolean
  onChange: (v: boolean) => void
  danger?: boolean
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className={cn('text-[13px] font-medium', danger ? 'text-warning-darker' : 'text-text-strong-950')}>{label}</p>
        <p className="text-[11.5px] text-text-soft-400 mt-0.5 leading-relaxed">{description}</p>
      </div>
      <button
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative shrink-0 h-5 w-9 rounded-full transition-colors',
          checked ? (danger ? 'bg-warning-base' : 'bg-primary-base') : 'bg-bg-sub-300'
        )}
      >
        <span
          className={cn(
            'block h-4 w-4 rounded-full bg-white shadow transition-transform mt-0.5',
            checked ? 'translate-x-[18px]' : 'translate-x-0.5'
          )}
        />
      </button>
    </div>
  )
}

function KeyRow({ name, description, configured, envVar, warning = false }: {
  name: string
  description: string
  configured: boolean
  envVar: string
  warning?: boolean
}) {
  return (
    <div className="flex items-center justify-between py-3 gap-3">
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-text-strong-950">{name}</p>
        <p className="text-[11.5px] text-text-soft-400 mt-0.5">{description}</p>
        <code className="text-[10.5px] font-mono text-text-sub-600 bg-bg-weak-50 px-1.5 py-0.5 rounded mt-1.5 inline-block">
          {envVar}
        </code>
      </div>
      <span
        className={cn(
          'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10.5px] uppercase tracking-wider font-medium shrink-0',
          configured
            ? 'bg-success-lighter text-success-darker'
            : warning
            ? 'bg-warning-lighter text-warning-darker'
            : 'bg-bg-weak-50 text-text-sub-600'
        )}
      >
        <span
          className={cn(
            'w-1.5 h-1.5 rounded-full',
            configured ? 'bg-success-base' : warning ? 'bg-warning-base' : 'bg-text-soft-400'
          )}
        />
        {configured ? 'Configured' : 'Not set'}
      </span>
    </div>
  )
}
