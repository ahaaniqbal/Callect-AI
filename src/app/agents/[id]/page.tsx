'use client'
import { useEffect, useState, useRef } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Phone, Save, Play, Pause, Volume2, Bot, Sparkles, FileText, TrendingUp, Clock, Languages } from 'lucide-react'
import { agentsApi, type Agent } from '@/lib/mocks/agents'
import { useOrg } from '@/lib/org'
import { useToast } from '@/lib/toast'
import { logAudit } from '@/lib/audit'
import TestCallModal from '@/components/agents/TestCallModal'
import { cn, formatDuration } from '@/lib/utils'

const SAMPLE_VARIABLES = [
  { key: '{{name}}',         label: 'Borrower name' },
  { key: '{{agent_name}}',   label: 'Agent name' },
  { key: '{{bank_name}}',    label: 'Bank name' },
  { key: '{{account_number}}', label: 'Loan account' },
  { key: '{{outstanding}}',  label: 'Outstanding amount' },
  { key: '{{dpd}}',          label: 'Days past due' },
  { key: '{{emi}}',          label: 'EMI amount' },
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
    if (!a) {
      router.replace('/agents')
      return
    }
    setAgent(a)
    setScript(a.script)
  }, [currentOrg, params?.id, router])

  const save = () => {
    if (!currentOrg || !agent) return
    const updated = agentsApi.update(currentOrg.id, agent.id, { script })
    if (updated) {
      setAgent(updated)
      logAudit('agent.script_updated', { target: agent.id, targetLabel: agent.name })
      showToast('Script saved', 'success', `${agent.name}'s script updated and audit-logged.`)
    }
  }

  const playPause = () => {
    const a = audioRef.current
    if (!a) return
    if (playing) { a.pause(); setPlaying(false) }
    else { a.play().catch(() => {}); setPlaying(true) }
  }

  const insertVar = (key: string) => {
    setScript(s => s + ' ' + key)
  }

  if (!agent) return null

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Back */}
      <Link href="/agents" className="inline-flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
        <ArrowLeft size={14} /> Back to agents
      </Link>

      {/* Header */}
      <div className="card p-6">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div className={cn('w-20 h-20 rounded-2xl bg-gradient-to-br flex items-center justify-center text-white text-3xl font-bold relative', agent.color)}>
              {agent.name[0]}
              {agent.active && (
                <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 border-4 border-white dark:border-gray-900" />
              )}
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">{agent.name}</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                {agent.flag} {agent.language_label} · {agent.tone} · {agent.voice_gender}
              </p>
              <div className="flex items-center gap-2 mt-3">
                <button onClick={() => setTesting(true)} className="btn-primary">
                  <Phone size={14} /> Run test call
                </button>
                <button onClick={playPause} className="btn-secondary">
                  {playing ? <Pause size={14} /> : <Play size={14} />}
                  Preview voice
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="card p-3 min-w-[120px]">
              <div className="flex items-center gap-1.5 text-[10px] text-slate-400 uppercase tracking-wider"><TrendingUp size={10} /> Success</div>
              <p className="text-xl font-display font-bold text-emerald-600 dark:text-emerald-400 mt-1">{agent.successRate}%</p>
            </div>
            <div className="card p-3 min-w-[120px]">
              <div className="flex items-center gap-1.5 text-[10px] text-slate-400 uppercase tracking-wider"><Phone size={10} /> Calls</div>
              <p className="text-xl font-display font-bold text-slate-900 dark:text-white mt-1">{agent.callsHandled.toLocaleString('en-IN')}</p>
            </div>
            <div className="card p-3 min-w-[120px]">
              <div className="flex items-center gap-1.5 text-[10px] text-slate-400 uppercase tracking-wider"><Clock size={10} /> Avg dur</div>
              <p className="text-xl font-display font-bold text-slate-900 dark:text-white mt-1">{formatDuration(agent.avgDuration)}</p>
            </div>
          </div>
        </div>

        {/* Hidden audio for voice preview */}
        <audio
          ref={audioRef}
          src="https://www.soundjay.com/buttons/sounds/beep-07a.mp3"
          onEnded={() => setPlaying(false)}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Script editor */}
        <div className="lg:col-span-2 card p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <FileText size={16} className="text-brand-500" />
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Conversation script</h2>
            </div>
            <button onClick={save} disabled={script === agent.script} className="btn-primary disabled:opacity-40">
              <Save size={14} /> Save script
            </button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
            Edit the opening script. The AI will adapt naturally based on borrower responses. Use template variables on the right.
          </p>
          <textarea
            value={script}
            onChange={e => setScript(e.target.value)}
            rows={18}
            className="input font-mono text-sm leading-relaxed"
          />
          <p className="text-[11px] text-slate-400 mt-2">{script.length} characters · approx. {Math.ceil(script.length / 5 / 150)} min spoken</p>
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles size={14} className="text-amber-500" />
              <h3 className="font-semibold text-sm text-slate-900 dark:text-white">Template variables</h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">Click to insert at end of script.</p>
            <div className="space-y-1">
              {SAMPLE_VARIABLES.map(v => (
                <button
                  key={v.key}
                  onClick={() => insertVar(v.key)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 hover:bg-brand-50 dark:hover:bg-brand-950/40 text-left group transition-colors"
                >
                  <code className="text-xs font-mono text-brand-600 dark:text-brand-400">{v.key}</code>
                  <span className="text-[10px] text-slate-400 group-hover:text-brand-500">{v.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center gap-2 mb-3">
              <Languages size={14} className="text-brand-500" />
              <h3 className="font-semibold text-sm text-slate-900 dark:text-white">Voice details</h3>
            </div>
            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between"><dt className="text-slate-400">Language</dt><dd className="font-medium text-slate-700 dark:text-slate-300">{agent.language_label} ({agent.language})</dd></div>
              <div className="flex justify-between"><dt className="text-slate-400">Tone</dt><dd className="font-medium text-slate-700 dark:text-slate-300">{agent.tone}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-400">Gender</dt><dd className="font-medium text-slate-700 dark:text-slate-300 capitalize">{agent.voice_gender}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-400">Provider</dt><dd className="font-mono text-slate-700 dark:text-slate-300">Sarvam AI</dd></div>
              <div className="flex justify-between"><dt className="text-slate-400">Sample rate</dt><dd className="font-mono text-slate-700 dark:text-slate-300">16kHz</dd></div>
            </dl>
          </div>

          <div className="card p-5 border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30">
            <div className="flex gap-2.5">
              <Bot size={15} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">AI safety</p>
                <p className="text-[11px] text-amber-600 dark:text-amber-500 mt-1 leading-snug">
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
