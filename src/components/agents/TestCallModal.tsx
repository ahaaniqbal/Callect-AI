'use client'
import { useEffect, useState, useRef } from 'react'
import { X, Phone, PhoneOff, Bot, User, Lock, CheckCircle2 } from 'lucide-react'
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
    const r = setTimeout(() => {
      setPhase('connected')
      logAudit('agent.tested', { target: agent.id, targetLabel: agent.name, meta: { language: agent.language, simulated: true } })

      const interval = 1300
      SAMPLE_TRANSCRIPT_LINES.forEach((entry, idx) => {
        const text = entry.text[agent.language] || entry.text['en-IN'] || entry.text['hi-IN']
        const t = setTimeout(() => {
          setLines(prev => [...prev, { speaker: entry.speaker, text: interpolate(text), at: Date.now() }])
        }, idx * interval)
        timersRef.current.push(t)
      })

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
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-bg-white-0 rounded-xl shadow-medium border border-stroke-soft-200 w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="px-5 py-4 border-b border-stroke-soft-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-11 h-11 rounded-lg bg-primary-lighter text-primary-darker flex items-center justify-center font-display text-[18px]">
                {agent.name[0]}
              </div>
              {phase === 'connected' && (
                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-primary-base border-2 border-bg-white-0 animate-pulse-dot" />
              )}
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <p className="text-[15px] font-medium text-text-strong-950">{agent.name}</p>
                <span className="text-[11px] font-mono text-text-soft-400">{agent.language}</span>
              </div>
              <p className="text-[12px] text-text-sub-600 mt-0.5 flex items-center gap-1.5">
                {phase === 'ringing' && (<><Phone size={11} className="animate-pulse" /> Ringing simulated borrower…</>)}
                {phase === 'connected' && (<><span className="w-1.5 h-1.5 rounded-full bg-primary-base" /> Live · <span className="tabular">{fmtElapsed()}</span></>)}
                {phase === 'ended' && (<><CheckCircle2 size={11} /> Call ended · <span className="tabular">{fmtElapsed()}</span></>)}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-md hover:bg-bg-weak-50 text-text-soft-400">
            <X size={14} />
          </button>
        </div>

        {/* Customer info bar */}
        <div className="px-5 py-2.5 bg-bg-weak-50 border-b border-stroke-soft-200 flex items-center gap-6 text-[11px]">
          <div><span className="text-text-soft-400">Borrower</span> <span className="font-medium text-text-strong-950 ml-1">{SAMPLE_NAME}</span></div>
          <div><span className="text-text-soft-400">Account</span> <span className="font-mono text-text-strong-950 ml-1">{SAMPLE_ACCT}</span></div>
          <div><span className="text-text-soft-400">Outstanding</span> <span className="font-medium text-text-strong-950 ml-1 tabular">{SAMPLE_AMOUNT}</span></div>
          <div><span className="text-text-soft-400">DPD</span> <span className="font-medium text-warning-darker ml-1 tabular">{SAMPLE_DPD}d</span></div>
        </div>

        {/* Transcript */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-3">
          {phase === 'ringing' && (
            <div className="text-center py-10 text-text-soft-400">
              <Phone size={24} className="mx-auto mb-3 animate-pulse" />
              <p className="text-[13px]">Connecting to borrower…</p>
            </div>
          )}
          {lines.map((line, i) => {
            const isAgent = line.speaker === 'agent'
            return (
              <div key={i} className={cn('flex gap-2.5 animate-slide-up', !isAgent && 'flex-row-reverse')}>
                <div className={cn(
                  'w-7 h-7 rounded-md flex items-center justify-center shrink-0',
                  isAgent ? 'bg-primary-lighter text-primary-darker' : 'bg-bg-weak-50 text-text-sub-600'
                )}>
                  {isAgent ? <Bot size={12} strokeWidth={1.75} /> : <User size={12} strokeWidth={1.75} />}
                </div>
                <div className={cn(
                  'max-w-[75%] rounded-lg px-3.5 py-2.5',
                  isAgent ? 'bg-primary-base text-white' : 'bg-bg-weak-50 text-text-strong-950'
                )}>
                  <p className={cn('text-[10px] uppercase tracking-wider mb-1 font-medium', isAgent ? 'text-white/70' : 'text-text-soft-400')}>
                    {isAgent ? agent.name : SAMPLE_NAME}
                  </p>
                  <p className="text-[13px] leading-snug">{line.text}</p>
                </div>
              </div>
            )
          })}
          {phase === 'ended' && (
            <div className="mt-6 p-4 rounded-md bg-success-lighter border border-success-light/40 flex items-start gap-2.5">
              <CheckCircle2 size={14} className="text-success-darker shrink-0 mt-0.5" />
              <div>
                <p className="text-[13px] font-medium text-success-darker">Call ended successfully</p>
                <p className="text-[11.5px] text-success-darker/80 mt-0.5">Outcome: Promise to Pay · Audit log entry recorded</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-stroke-soft-200 flex items-center justify-between bg-bg-weak-50">
          <p className="text-[11px] text-text-soft-400 inline-flex items-center gap-1.5">
            <Lock size={10} /> Simulated test call · No actual call placed
          </p>
          {phase !== 'ended' ? (
            <button onClick={endNow} className="btn-danger">
              <PhoneOff size={12} /> End call
            </button>
          ) : (
            <button onClick={onClose} className="btn-primary">Close</button>
          )}
        </div>
      </div>
    </div>
  )
}
