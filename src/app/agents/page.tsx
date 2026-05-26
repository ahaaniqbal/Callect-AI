'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Bot, Phone, ChevronRight, Sparkles, TrendingUp, Clock } from 'lucide-react'
import { agentsApi, type Agent } from '@/lib/mocks/agents'
import { useOrg } from '@/lib/org'
import TestCallModal from '@/components/agents/TestCallModal'
import { cn, formatDuration } from '@/lib/utils'

export default function AgentsPage() {
  const { currentOrg } = useOrg()
  const [agents, setAgents] = useState<Agent[]>([])
  const [testing, setTesting] = useState<Agent | null>(null)

  useEffect(() => {
    if (!currentOrg) return
    setAgents(agentsApi.list(currentOrg.id))
  }, [currentOrg])

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Hero */}
      <div className="card p-6 bg-gradient-to-br from-brand-500 via-brand-600 to-brand-800 text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_20%_30%,rgba(255,255,255,0.4),transparent_50%),radial-gradient(circle_at_80%_70%,rgba(255,255,255,0.3),transparent_50%)]" />
        <div className="relative flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Sparkles size={16} className="opacity-80" />
              <p className="text-xs uppercase tracking-widest font-semibold opacity-80">Vernacular AI agents</p>
            </div>
            <h1 className="font-display text-3xl font-bold">Pick the right voice for every borrower</h1>
            <p className="text-sm opacity-80 mt-2 max-w-xl">
              Each agent speaks a distinct Indian language with a calibrated tone — empathetic, professional, or assertive — and adapts mid-call to borrower sentiment.
            </p>
          </div>
          <div className="hidden lg:flex flex-col items-end gap-1.5">
            <div className="text-3xl font-display font-bold">{agents.length}</div>
            <div className="text-xs uppercase tracking-wider opacity-70">agents</div>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {agents.map(a => (
          <div key={a.id} className="card p-5 hover:border-brand-200 dark:hover:border-brand-800 transition-all">
            <div className="flex items-start justify-between mb-4">
              <div className={cn('w-14 h-14 rounded-2xl bg-gradient-to-br flex items-center justify-center text-white text-xl font-bold relative', a.color)}>
                {a.name[0]}
                {a.active && (
                  <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white dark:border-gray-900 animate-pulse" />
                )}
              </div>
              <span className={cn('badge', a.active ? 'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-950/40' : 'text-slate-500 bg-slate-100 dark:text-slate-400 dark:bg-slate-800')}>
                {a.active ? 'Active' : 'Inactive'}
              </span>
            </div>

            <div>
              <p className="font-display font-bold text-base text-slate-900 dark:text-white">{a.name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {a.flag} {a.language_label} · {a.tone}
              </p>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-1 text-[10px] text-slate-400 uppercase tracking-wider">
                  <TrendingUp size={9} /> Win
                </div>
                <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">{a.successRate}%</p>
              </div>
              <div>
                <div className="flex items-center gap-1 text-[10px] text-slate-400 uppercase tracking-wider">
                  <Phone size={9} /> Calls
                </div>
                <p className="text-sm font-bold text-slate-800 dark:text-white mt-0.5">{a.callsHandled.toLocaleString('en-IN')}</p>
              </div>
              <div>
                <div className="flex items-center gap-1 text-[10px] text-slate-400 uppercase tracking-wider">
                  <Clock size={9} /> Avg
                </div>
                <p className="text-sm font-bold text-slate-800 dark:text-white mt-0.5">{formatDuration(a.avgDuration)}</p>
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              <button onClick={() => setTesting(a)} className="btn-primary flex-1 justify-center text-xs">
                <Phone size={13} /> Test call
              </button>
              <Link href={`/agents/${a.id}`} className="btn-secondary text-xs">
                <ChevronRight size={13} />
              </Link>
            </div>
          </div>
        ))}
      </div>

      {testing && <TestCallModal agent={testing} onClose={() => setTesting(null)} />}
    </div>
  )
}
