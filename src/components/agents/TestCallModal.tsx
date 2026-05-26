'use client'
import { useEffect, useState, useRef } from 'react'
import { X, Phone, PhoneOff, Bot, User } from 'lucide-react'
import type { Agent } from '@/lib/mocks/agents'
import { SAMPLE_TRANSCRIPT_LINES } from '@/lib/mocks/agents'
import { logAudit } from '@/lib/audit'
import { useOrg } from '@/lib/org'
import { cn } from '@/lib/utils'

type Phase = 'ringing' | 'connected' | 'ended'

interface Line {
  speaker: 'agent' | 'customer'
  text: string
  at: number
}

const SAMPLE_NAME = 'Rajesh Kumar'
const SAMPLE_ACCT = 'LN0042189'
const SAMPLE_AMOUNT = '₹47,230'
const SAMPLE_DPD = '45'

export default function TestCallModal({ agent, onClose }: { agent: Agent; onClose: () => void }) {
  const { currentOrg } = useOrg()
  const [phase, setPhase] = useState<Phase>('ringing')
  const [lines, setLines] = useState<Line[]>([])
  const [elapsed, setElapsed] = useState(0)
  const timersRef = useRef<NodeJS.Timeout[]>([])
  const scrollRef = useRef<HTMLDivElement>(null)

  const interpolate = (text: string) => text
    .replace('{{agent}}', agent.name)
    .replace('{{bank}}', currentOrg?.name || 'your bank')
    .replace('{{name}}', SAMPLE_NAME)
    .replace('{{account}}', SAMPLE_ACCT)
    .replace('{{amount}}', SAMPLE_AMOUNT)
    .replace('{{dpd}}', SAMPLE_DPD)

  useEffect(() => {
    // ringing → 2s → connected
    const r = setTimeout(() => {
      setPhase('connected')
      // log on connect
      logAudit('agent.tested', {
        target: agent.id,
        targetLabel: agent.name,
        meta: { language: agent.language, simulated: true },
      })

      // Schedule transcript lines
      const interval = 1300
      SAMPLE_TRANSCRIPT_LINES.forEach((entry, idx) => {
        const text = entry.text[agent.language] || entry.text['en-IN'] || entry.text['hi-IN']
        const t = setTimeout(() => {
          setLines(prev => [...prev, { speaker: entry.speaker, text: interpolate(text), at: Date.now() }])
        }, idx * interval)
        timersRef.current.push(t)
      })

      // Auto-end
      const endTimer = setTimeout(() => setPhase('ended'), SAMPLE_TRANSCRIPT_LINES.length * interval + 1500)
      timersRef.current.push(endTimer)
    }, 2000)
    timersRef.current.push(r)

    return () => {
      timersRef.current.forEach(clearTimeout)
      timersRef.current = []
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (phase !== 'connected') return
    const i = setInterval(() => setElapsed(e => e + 1), 1000)
    return () => clearInterval(i)
  }, [phase])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [lines])

  const endNow = () => {
    timersRef.current.forEach(clearTimeout)
    setPhase('ended')
  }

  const fmtElapsed = () => `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={cn('w-11 h-11 rounded-full bg-gradient-to-br flex items-center justify-center text-white font-bold relative', agent.color)}>
              {agent.name[0]}
              {phase === 'connected' && (
                <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white dark:border-gray-900 animate-pulse" />
              )}
            </div>
            <div>
              <p className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                {agent.name}
                <span className="text-xs font-mono text-slate-400 font-normal">· {agent.language}</span>
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {phase === 'ringing' && '📞 Ringing simulated borrower…'}
                {phase === 'connected' && `Live · ${fmtElapsed()}`}
                {phase === 'ended' && `Call ended · ${fmtElapsed()}`}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800">
            <X size={16} className="text-slate-400" />
          </button>
        </div>

        {/* Customer info bar */}
        <div className="px-6 py-2.5 bg-slate-50 dark:bg-slate-950/40 border-b border-slate-100 dark:border-slate-800 flex items-center gap-6 text-[11px]">
          <div><span className="text-slate-400">Borrower:</span> <span className="font-semibold text-slate-700 dark:text-slate-300">{SAMPLE_NAME}</span></div>
          <div><span className="text-slate-400">Acct:</span> <span className="font-mono text-slate-700 dark:text-slate-300">{SAMPLE_ACCT}</span></div>
          <div><span className="text-slate-400">Outstanding:</span> <span className="font-semibold text-rose-600">{SAMPLE_AMOUNT}</span></div>
          <div><span className="text-slate-400">DPD:</span> <span className="font-semibold text-amber-600">{SAMPLE_DPD}d</span></div>
        </div>

        {/* Transcript */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-3">
          {phase === 'ringing' && (
            <div className="text-center py-10 text-slate-400">
              <Phone size={28} className="mx-auto mb-3 animate-pulse" />
              <p className="text-sm">Connecting to borrower…</p>
            </div>
          )}
          {lines.map((line, i) => {
            const isAgent = line.speaker === 'agent'
            return (
              <div key={i} className={cn('flex gap-3 animate-slide-up', !isAgent && 'flex-row-reverse')}>
                <div className={cn('w-8 h-8 rounded-full flex items-center justify-center shrink-0', isAgent ? 'bg-brand-100 dark:bg-brand-950' : 'bg-slate-100 dark:bg-slate-800')}>
                  {isAgent ? <Bot size={14} className="text-brand-600" /> : <User size={14} className="text-slate-600 dark:text-slate-400" />}
                </div>
                <div className={cn('max-w-[75%] rounded-2xl px-4 py-2.5', isAgent ? 'bg-brand-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200')}>
                  <p className={cn('text-[10px] font-semibold uppercase tracking-wider mb-0.5', isAgent ? 'text-brand-100' : 'text-slate-400')}>
                    {isAgent ? agent.name : SAMPLE_NAME}
                  </p>
                  <p className="text-sm leading-snug">{line.text}</p>
                </div>
              </div>
            )
          })}
          {phase === 'ended' && (
            <div className="mt-6 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-center">
              <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">✓ Call ended successfully</p>
              <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">Outcome: Promise to Pay · Audit log entry recorded</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/40">
          <p className="text-[11px] text-slate-400">
            🔒 This is a simulated test call · No actual call placed
          </p>
          {phase !== 'ended' ? (
            <button onClick={endNow} className="btn-danger">
              <PhoneOff size={14} /> End call
            </button>
          ) : (
            <button onClick={onClose} className="btn-primary">Close</button>
          )}
        </div>
      </div>
    </div>
  )
}
