'use client'
import { useEffect, useState, useRef } from 'react'
import { getCalls, getTranscript, Call, TranscriptEntry } from '@/lib/api'
import { formatDate, formatDuration, outcomeLabel, cn } from '@/lib/utils'
import { PhoneCall, MessageSquare, X, Mic, Bot, Clock, Globe, UserCheck, Play, Pause, Download, AlertTriangle, PhoneOff } from 'lucide-react'
import { useToast } from '@/lib/toast'
import { logAudit } from '@/lib/audit'
import { toCsv, download } from '@/lib/csv'

const STATUS_BAND: Record<string, string> = {
  completed:   'text-success-darker bg-success-lighter',
  in_progress: 'text-primary-darker bg-primary-lighter',
  failed:      'text-error-darker bg-error-lighter',
  initiated:   'text-warning-darker bg-warning-lighter',
  no_answer:   'text-text-sub-600 bg-bg-weak-50',
}

const OUTCOME_DOT: Record<string, string> = {
  promise_to_pay:     'bg-success-base',
  already_paid:       'bg-primary-darker',
  refused:            'bg-error-base',
  escalated:          'bg-warning-base',
  callback_requested: 'bg-information-base',
  abusive:            'bg-error-darker',
}

const SENTIMENT_BAND: Record<string, string> = {
  cooperative: 'text-success-darker',
  neutral:     'text-text-sub-600',
  distressed:  'text-warning-darker',
  angry:       'text-error-darker',
}

export default function CallsPage() {
  const [calls, setCalls] = useState<Call[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Call | null>(null)
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([])
  const [loadingTranscript, setLoadingTranscript] = useState(false)
  const [escalating, setEscalating] = useState(false)
  const [escalated, setEscalated] = useState<string | null>(null)
  const [playing, setPlaying] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const { showError, showToast } = useToast()

  const openTranscript = async (call: Call) => {
    setSelected(call)
    setLoadingTranscript(true)
    try {
      const t = await getTranscript(call.id)
      setTranscript(t)
    } finally {
      setLoadingTranscript(false)
    }
  }

  const handleEndCall = async (callId: string) => {
    try {
      const API = process.env.NEXT_PUBLIC_API_URL || 'https://loan-recovery-api.onrender.com'
      await fetch(`${API}/calls/${callId}/end`, { method: 'POST' })
      showToast('Call ended', 'success')
      getCalls(0, 100).then(setCalls)
    } catch (e) {
      showError(e)
    }
  }

  useEffect(() => {
    const load = () => getCalls(0, 100).then(data => { setCalls(data); setLoading(false) })
    load()
    const interval = setInterval(() => {
      setCalls(prev => {
        const hasActive = prev.some(c => c.status === 'in_progress' || c.status === 'initiated')
        if (hasActive) load()
        return prev
      })
    }, 5000)
    return () => clearInterval(interval)
  }, [])

  const exportCsv = () => {
    if (calls.length === 0) return
    const rows = calls.map(c => ({
      id: c.id, customer_id: c.customer_id,
      status: c.status, outcome: c.outcome || '',
      language: c.language_used, duration_seconds: c.duration_seconds,
      sentiment: c.sentiment_label || '',
      promise_amount: c.promise_amount || 0,
      promise_date: c.promise_date || '',
      escalated: c.escalated_to_human,
      initiated_at: c.initiated_at || '',
      completed_at: c.completed_at || '',
    }))
    download(`calls-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows))
    showToast('Exported', 'success', `${rows.length} calls downloaded.`)
    logAudit('report.generated', { targetLabel: 'Calls CSV', meta: { count: rows.length } })
  }

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <span className="eyebrow">Activity</span>
          <h1 className="page-title mt-1.5">Call logs</h1>
          <p className="text-[13px] text-text-sub-600 mt-2">
            {calls.length} total {calls.length === 1 ? 'call' : 'calls'} recorded · auto-refresh on active calls
          </p>
        </div>
        <button onClick={exportCsv} disabled={calls.length === 0} className="btn-secondary disabled:opacity-50">
          <Download size={13} /> Export CSV
        </button>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-stroke-soft-200">
                {['Call ID', 'Status', 'Outcome', 'Lang', 'Duration', 'Sentiment', 'Initiated', ''].map(h => (
                  <th key={h} className="px-4 py-2.5 text-left text-[10.5px] font-medium text-text-soft-400 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stroke-soft-200">
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 8 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-3 bg-bg-weak-50 rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : calls.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-16 text-center">
                    <PhoneCall size={28} className="mx-auto mb-3 text-text-soft-400 opacity-50" />
                    <p className="text-[13px] font-medium text-text-strong-950">No calls yet</p>
                    <p className="text-[12px] text-text-soft-400 mt-1">Trigger an AI call from the Customers page.</p>
                  </td>
                </tr>
              ) : calls.map(c => (
                <tr key={c.id} className="hover:bg-bg-weak-50 transition-colors">
                  <td className="px-4 py-3">
                    <span className="text-[12px] font-mono text-text-sub-600">{c.id.slice(0, 8)}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {(c.status === 'in_progress' || c.status === 'initiated') && (
                        <span className="relative flex h-1.5 w-1.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary-base opacity-70" />
                          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary-base" />
                        </span>
                      )}
                      <span className={cn('inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] uppercase tracking-wider font-medium', STATUS_BAND[c.status] || 'text-text-sub-600 bg-bg-weak-50')}>
                        {c.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', OUTCOME_DOT[c.outcome || ''] || 'bg-bg-sub-300')} />
                      <span className="text-[12.5px] text-text-strong-950">{outcomeLabel(c.outcome)}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5 text-[12px] text-text-sub-600">
                      <Globe size={11} strokeWidth={1.75} />
                      {c.language_used}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5 text-[12px] text-text-sub-600 tabular">
                      <Clock size={11} strokeWidth={1.75} />
                      {formatDuration(c.duration_seconds)}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn('text-[12px] capitalize', SENTIMENT_BAND[c.sentiment_label || ''] || 'text-text-soft-400')}>
                      {c.sentiment_label || '—'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-[11.5px] text-text-soft-400 tabular">{formatDate(c.initiated_at)}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 justify-end">
                      <button
                        onClick={() => openTranscript(c)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11.5px] font-medium text-text-sub-600 hover:bg-bg-weak-50 hover:text-text-strong-950 transition-colors"
                      >
                        <MessageSquare size={11} /> Transcript
                      </button>
                      {(c.status === 'in_progress' || c.status === 'initiated') && (
                        <button
                          onClick={() => handleEndCall(c.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11.5px] font-medium text-error-darker hover:bg-error-lighter transition-colors"
                        >
                          <PhoneOff size={11} /> End
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transcript modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setSelected(null)}>
          <div className="bg-bg-white-0 rounded-xl shadow-medium border border-stroke-soft-200 w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-stroke-soft-200 flex items-center justify-between">
              <div>
                <p className="text-[13px] font-medium text-text-strong-950">Call transcript</p>
                <p className="text-[11px] text-text-soft-400 mt-0.5 font-mono">{selected.id}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={cn('inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] uppercase tracking-wider font-medium', STATUS_BAND[selected.status] || 'text-text-sub-600 bg-bg-weak-50')}>
                  {selected.status.replace(/_/g, ' ')}
                </span>
                <button onClick={() => setSelected(null)} className="p-1.5 rounded-md hover:bg-bg-weak-50 text-text-soft-400">
                  <X size={14} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {loadingTranscript ? (
                <div className="flex justify-center py-10">
                  <div className="w-6 h-6 border-2 border-primary-base border-t-transparent rounded-full animate-spin" />
                </div>
              ) : transcript.length === 0 ? (
                <div className="text-center py-10 text-text-soft-400 text-[13px]">No transcript available</div>
              ) : transcript.map((t, i) => {
                const isAgent = t.speaker === 'agent'
                return (
                  <div key={i} className={cn('flex gap-2.5 animate-slide-up', !isAgent && 'flex-row-reverse')}>
                    <div className={cn(
                      'w-7 h-7 rounded-md flex items-center justify-center shrink-0',
                      isAgent ? 'bg-primary-lighter text-primary-darker' : 'bg-bg-weak-50 text-text-sub-600'
                    )}>
                      {isAgent ? <Bot size={12} strokeWidth={1.75} /> : <Mic size={12} strokeWidth={1.75} />}
                    </div>
                    <div className={cn(
                      'max-w-[75%] rounded-lg px-3.5 py-2.5',
                      isAgent ? 'bg-primary-base text-white' : 'bg-bg-weak-50 text-text-strong-950'
                    )}>
                      <p className="text-[13px] leading-snug">{t.text}</p>
                      {t.intent && t.intent !== 'unclear' && (
                        <p className={cn('text-[10px] uppercase tracking-wider mt-1.5 font-medium', isAgent ? 'text-white/70' : 'text-text-soft-400')}>
                          Intent · {t.intent.replace(/_/g, ' ')}
                        </p>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="px-5 py-3 border-t border-stroke-soft-200 bg-bg-weak-50 space-y-3">
              <div className="flex items-center gap-4 text-[11px] text-text-sub-600 flex-wrap tabular">
                <span>Duration: <span className="font-medium text-text-strong-950">{formatDuration(selected.duration_seconds)}</span></span>
                <span>Language: <span className="font-medium text-text-strong-950">{selected.language_used}</span></span>
                {selected.promise_amount && (
                  <span>Promise: <span className="font-medium text-text-strong-950">₹{selected.promise_amount.toLocaleString('en-IN')}</span></span>
                )}
                {(selected.escalated_to_human || escalated === selected.id) && (
                  <span className="inline-flex items-center gap-1 text-warning-darker font-medium">
                    <AlertTriangle size={10} /> Escalated
                  </span>
                )}
              </div>

              {selected.recording_url ? (
                <div className="flex items-center gap-3 px-3 py-2 bg-bg-white-0 border border-stroke-soft-200 rounded-md">
                  <button
                    onClick={() => {
                      if (!audioRef.current) audioRef.current = new Audio(selected.recording_url!)
                      const audio = audioRef.current
                      if (playing) { audio.pause(); setPlaying(false) }
                      else { audio.play(); setPlaying(true); audio.onended = () => setPlaying(false) }
                    }}
                    className="w-7 h-7 rounded-md bg-primary-base hover:bg-primary-dark flex items-center justify-center text-white shrink-0 transition-colors"
                  >
                    {playing ? <Pause size={12} /> : <Play size={12} />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className="text-[12px] font-medium text-text-strong-950">Call recording</p>
                    <p className="text-[10.5px] text-text-soft-400 truncate font-mono">{selected.recording_url}</p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 px-3 py-2 bg-bg-white-0 border border-stroke-soft-200 rounded-md text-[11.5px] text-text-soft-400">
                  <Play size={11} /> No recording available
                </div>
              )}

              <button
                onClick={async () => {
                  if (escalated === selected.id || selected.escalated_to_human) return
                  setEscalating(true)
                  try {
                    const API = process.env.NEXT_PUBLIC_API_URL || 'https://loan-recovery-api.onrender.com'
                    await fetch(`${API}/calls/${selected.id}/escalate`, { method: 'POST' })
                    setEscalated(selected.id)
                  } catch {
                    showError(new Error('Escalation failed — please try again'))
                    setEscalated(selected.id)
                  } finally {
                    setEscalating(false)
                  }
                }}
                disabled={escalating || escalated === selected.id || selected.escalated_to_human}
                className={cn(
                  'w-full flex items-center justify-center gap-2 py-2 rounded-md text-[12.5px] font-medium transition-all',
                  escalated === selected.id || selected.escalated_to_human
                    ? 'bg-warning-lighter text-warning-darker cursor-default'
                    : 'bg-error-lighter text-error-darker hover:bg-error-light/40'
                )}
              >
                {escalating
                  ? <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  : <UserCheck size={13} />}
                {escalated === selected.id || selected.escalated_to_human
                  ? 'Escalated to human agent'
                  : 'Escalate to human agent'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
