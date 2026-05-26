'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Phone, ChevronRight, TrendingUp, Clock, Sparkles } from 'lucide-react'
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
          <div className="flex items-center gap-2 text-primary-darker mb-3">
            <Sparkles size={13} />
            <span className="eyebrow !text-primary-darker">Vernacular AI agents</span>
          </div>
          <h1 className="display-h1">
            Pick the right voice<br/>for every borrower.
          </h1>
          <p className="text-[14px] text-text-sub-600 mt-5 max-w-md leading-relaxed">
            Each agent speaks a distinct Indian language with a calibrated tone — empathetic, professional, or assertive — and adapts mid-call to borrower sentiment.
          </p>
        </div>
        <div className="text-right">
          <p className="eyebrow">Total agents</p>
          <p className="font-display text-[44px] leading-none text-text-strong-950 mt-1.5 tabular">{agents.length}</p>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {agents.map(a => (
          <div key={a.id} className="card p-5 hover:shadow-regular hover:border-primary-light transition-all group">
            <div className="flex items-start justify-between mb-4">
              <div className="w-10 h-10 rounded-lg bg-primary-lighter text-primary-darker flex items-center justify-center text-[15px] font-semibold font-display">
                {a.name[0]}
              </div>
              {a.active ? (
                <span className="inline-flex items-center gap-1.5 text-[11px] text-text-sub-600">
                  <span className="w-1.5 h-1.5 rounded-full bg-success-base" />
                  Active
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[11px] text-text-soft-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-text-soft-400" />
                  Off
                </span>
              )}
            </div>

            <p className="text-[14px] font-medium text-text-strong-950">{a.name}</p>
            <p className="text-[12px] text-text-sub-600 mt-0.5">{a.language_label} · {a.tone}</p>

            <div className="mt-5 pt-4 border-t border-stroke-soft-200 space-y-2">
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-text-soft-400 inline-flex items-center gap-1.5"><TrendingUp size={11} /> Win rate</span>
                <span className="font-medium text-text-strong-950 tabular">{a.successRate}%</span>
              </div>
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-text-soft-400 inline-flex items-center gap-1.5"><Phone size={11} /> Calls</span>
                <span className="font-medium text-text-strong-950 tabular">{a.callsHandled.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-text-soft-400 inline-flex items-center gap-1.5"><Clock size={11} /> Avg duration</span>
                <span className="font-medium text-text-strong-950 tabular">{formatDuration(a.avgDuration)}</span>
              </div>
            </div>

            <div className="mt-5 flex gap-2">
              <button onClick={() => setTesting(a)} className="btn-primary flex-1 !h-8 text-[12px]">
                <Phone size={12} /> Test call
              </button>
              <Link href={`/agents/${a.id}`} className="btn-secondary !h-8 !px-2.5 text-[12px]">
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
