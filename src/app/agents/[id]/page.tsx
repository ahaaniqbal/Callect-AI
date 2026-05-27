'use client'
import { useEffect, useState, useRef } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Phone, Save, Play, Pause, Bot, Sparkles, FileText, TrendingUp, Clock, Languages, AlertTriangle } from 'lucide-react'
import { agentsApi, type Agent } from '@/lib/mocks/agents'
import { useOrg } from '@/lib/org'
import { useToast } from '@/lib/toast'
import { logAudit } from '@/lib/audit'
import TestCallModal from '@/components/agents/TestCallModal'
import { formatDuration } from '@/lib/utils'

const SAMPLE_VARIABLES = [
  { key: '{{name}}',           label: 'Borrower name' },
  { key: '{{agent_name}}',     label: 'Agent name' },
  { key: '{{bank_name}}',      label: 'Bank name' },
  { key: '{{account_number}}', label: 'Loan account' },
  { key: '{{outstanding}}',    label: 'Outstanding amount' },
  { key: '{{dpd}}',            label: 'Days past due' },
  { key: '{{emi}}',            label: 'EMI amount' },
]

export default function AgentDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const { currentOrg } = useOrg()
  const { showToast } = useToast()
  const [agent, setAgent] = useState<Agent | null>(null)
  const [script, setScript] = useState('')
  const [testing, setTesting] = useState(false)
  const [playing, setPlaying] = useState(false)
  const audioRef = useRef<HTMLAudioElement>(null)

  useEffect(() => {
    if (!currentOrg || !params?.id) return
    const a = agentsApi.get(currentOrg.id, params.id)
    if (!a) { router.replace('/agents'); return }
    setAgent(a)
    setScript(a.script)
  }, [currentOrg, params?.id, router])

  const save = () => {
    if (!currentOrg || !agent) return
    const updated = agentsApi.update(currentOrg.id, agent.id, { script })
    if (updated) {
      setAgent(updated)
      logAudit('agent.script_updated', { target: agent.id, targetLabel: agent.name })
      showToast('Script saved', 'success', `${agent.name}'s script updated.`)
    }
  }

  const playPause = () => {
    const a = audioRef.current
    if (!a) return
    if (playing) { a.pause(); setPlaying(false) }
    else { a.play().catch(() => {}); setPlaying(true) }
  }

  const insertVar = (key: string) => setScript(s => s + ' ' + key)

  if (!agent) return null

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <Link href="/agents" className="inline-flex items-center gap-1.5 text-[12px] text-text-sub-600 hover:text-text-strong-950">
        <ArrowLeft size={12} /> Back to agents
      </Link>

      {/* Header */}
      <div className="card p-6">
        <div className="flex items-start justify-between flex-wrap gap-5">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-16 h-16 rounded-lg bg-primary-lighter text-primary-darker flex items-center justify-center font-display text-[28px]">
                {agent.name[0]}
              </div>
              {agent.active && (
                <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-success-base border-2 border-bg-white-0" />
              )}
            </div>
            <div>
              <span className="eyebrow">{agent.tone}</span>
              <h1 className="page-title mt-1.5">{agent.name}</h1>
              <p className="text-[12.5px] text-text-soft-400 mt-2">
                {agent.language_label} ({agent.language}) · {agent.voice_gender}
              </p>
              <div className="flex items-center gap-2 mt-4">
                <button onClick={() => setTesting(true)} className="btn-primary">
                  <Phone size={13} /> Run test call
                </button>
                <button onClick={playPause} className="btn-secondary">
                  {playing ? <Pause size={13} /> : <Play size={13} />}
                  Preview voice
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {[
              { icon: TrendingUp, label: 'Success',  value: `${agent.successRate}%` },
              { icon: Phone,      label: 'Calls',    value: agent.callsHandled.toLocaleString('en-IN') },
              { icon: Clock,      label: 'Avg dur',  value: formatDuration(agent.avgDuration) },
            ].map(s => {
              const Icon = s.icon
              return (
                <div key={s.label} className="min-w-[110px]">
                  <div className="flex items-center gap-1.5 text-text-soft-400">
                    <Icon size={10} strokeWidth={1.75} />
                    <span className="text-[10px] uppercase tracking-wider font-medium">{s.label}</span>
                  </div>
                  <p className="font-display text-[24px] leading-none mt-2 tabular text-text-strong-950">{s.value}</p>
                </div>
              )
            })}
          </div>
        </div>

        <audio
          ref={audioRef}
          src="https://www.soundjay.com/buttons/sounds/beep-07a.mp3"
          onEnded={() => setPlaying(false)}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Script editor */}
        <div className="lg:col-span-2 card p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <FileText size={14} className="text-text-sub-600" strokeWidth={1.75} />
              <p className="section-title">Conversation script</p>
            </div>
            <button onClick={save} disabled={script === agent.script} className="btn-primary disabled:opacity-40">
              <Save size={13} /> Save
            </button>
          </div>
          <p className="text-[12px] text-text-sub-600 mb-3 leading-relaxed">
            Edit the opening script. The AI will adapt naturally based on borrower responses. Use template variables on the right.
          </p>
          <textarea
            value={script}
            onChange={e => setScript(e.target.value)}
            rows={18}
            className="input font-mono text-[12.5px] leading-relaxed"
          />
          <p className="text-[10.5px] text-text-soft-400 mt-2 tabular">
            {script.length} characters · approx. {Math.ceil(script.length / 5 / 150)} min spoken
          </p>
        </div>

        {/* Sidebar */}
        <div className="space-y-3">
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles size={13} className="text-text-sub-600" strokeWidth={1.75} />
              <p className="section-title">Template variables</p>
            </div>
            <p className="text-[11.5px] text-text-soft-400 mb-3">Click to insert at end of script.</p>
            <div className="space-y-1">
              {SAMPLE_VARIABLES.map(v => (
                <button
                  key={v.key}
                  onClick={() => insertVar(v.key)}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md bg-bg-weak-50 hover:bg-primary-lighter text-left group transition-colors"
                >
                  <code className="text-[11px] font-mono text-text-strong-950 group-hover:text-primary-darker">{v.key}</code>
                  <span className="text-[10px] text-text-soft-400 group-hover:text-primary-darker">{v.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center gap-2 mb-3">
              <Languages size={13} className="text-text-sub-600" strokeWidth={1.75} />
              <p className="section-title">Voice details</p>
            </div>
            <dl className="space-y-2 text-[12px]">
              <div className="flex justify-between"><dt className="text-text-soft-400">Language</dt><dd className="font-medium text-text-strong-950">{agent.language_label}</dd></div>
              <div className="flex justify-between"><dt className="text-text-soft-400">Tone</dt><dd className="font-medium text-text-strong-950">{agent.tone}</dd></div>
              <div className="flex justify-between"><dt className="text-text-soft-400">Gender</dt><dd className="font-medium text-text-strong-950 capitalize">{agent.voice_gender}</dd></div>
              <div className="flex justify-between"><dt className="text-text-soft-400">Provider</dt><dd className="font-mono text-text-strong-950">Sarvam AI</dd></div>
              <div className="flex justify-between"><dt className="text-text-soft-400">Sample rate</dt><dd className="font-mono text-text-strong-950 tabular">16 kHz</dd></div>
            </dl>
          </div>

          <div className="card p-4 bg-warning-lighter border-transparent">
            <div className="flex gap-2.5">
              <AlertTriangle size={13} className="text-warning-darker shrink-0 mt-0.5" />
              <div>
                <p className="text-[12px] font-medium text-warning-darker">AI safety</p>
                <p className="text-[11px] text-warning-darker/80 mt-1 leading-relaxed">
                  Prohibited phrases (e.g. dhamki, arrest, police) are auto-blocked. The AI will rephrase or skip lines that match the org&apos;s policy.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {testing && <TestCallModal agent={agent} onClose={() => setTesting(false)} />}
    </div>
  )
}
