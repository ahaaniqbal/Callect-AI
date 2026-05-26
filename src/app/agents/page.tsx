'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Phone, ChevronRight, TrendingUp, Clock } from 'lucide-react'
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
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Editorial header */}
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div className="max-w-2xl">
          <span className="eyebrow">Vernacular AI agents</span>
          <h1 className="page-title mt-2">
            Pick the right voice for every borrower.
          </h1>
          <p className="text-sm text-muted-foreground mt-3 max-w-lg leading-relaxed">
            Each agent speaks a distinct Indian language with a calibrated tone — empathetic, professional, or assertive — and adapts mid-call to borrower sentiment.
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground tracking-wide uppercase">Total agents</p>
          <p className="font-display text-4xl text-foreground mt-1 tabular-nums">{agents.length}</p>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {agents.map(a => (
          <div key={a.id} className="card p-5 hover:bg-accent/30 transition-colors group">
            <div className="flex items-start justify-between mb-4">
              <div className="w-10 h-10 rounded-md bg-secondary text-secondary-foreground flex items-center justify-center text-sm font-semibold">
                {a.name[0]}
              </div>
              <span className={cn('badge text-[10px]', a.active ? 'badge-success' : '')}>
                {a.active ? 'Active' : 'Off'}
              </span>
            </div>

            <p className="font-medium text-sm text-foreground">{a.name}</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {a.language_label} · {a.tone}
            </p>

            <div className="mt-5 pt-4 border-t border-border space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground inline-flex items-center gap-1.5"><TrendingUp size={11} /> Win rate</span>
                <span className="font-medium text-foreground tabular-nums">{a.successRate}%</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground inline-flex items-center gap-1.5"><Phone size={11} /> Calls</span>
                <span className="font-medium text-foreground tabular-nums">{a.callsHandled.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground inline-flex items-center gap-1.5"><Clock size={11} /> Avg duration</span>
                <span className="font-medium text-foreground tabular-nums">{formatDuration(a.avgDuration)}</span>
              </div>
            </div>

            <div className="mt-5 flex gap-2">
              <button onClick={() => setTesting(a)} className="btn-primary flex-1 text-xs h-8">
                <Phone size={12} /> Test call
              </button>
              <Link href={`/agents/${a.id}`} className="btn-outline text-xs h-8 px-2">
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
