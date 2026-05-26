'use client'
import { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import { ArrowLeft, Kanban as KanbanIcon, IndianRupee, Plus, AlertCircle, CheckCircle2, X } from 'lucide-react'
import { getCalls, getCustomers, type Call, type Customer } from '@/lib/api'
import { paymentsApi, type PaymentPromise, type PromiseStage } from '@/lib/mocks/payments'
import KanbanCard from '@/components/payments/KanbanCard'
import { useOrg } from '@/lib/org'
import { useToast } from '@/lib/toast'
import { logAudit } from '@/lib/audit'
import { formatCurrency, cn } from '@/lib/utils'

const STAGES: { id: PromiseStage; label: string; color: string; icon: any; desc: string }[] = [
  { id: 'pending',   label: 'Pending',   color: 'amber',   icon: AlertCircle,  desc: 'Borrower promised — awaiting confirmation' },
  { id: 'confirmed', label: 'Confirmed', color: 'brand',   icon: CheckCircle2, desc: 'Link sent / re-confirmed via call' },
  { id: 'broken',    label: 'Broken',    color: 'rose',    icon: X,            desc: 'Missed promise — re-engage' },
  { id: 'honored',   label: 'Honored',   color: 'emerald', icon: CheckCircle2, desc: 'Payment received & matched' },
]

const STAGE_BG: Record<string, string> = {
  amber: 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900',
  brand: 'bg-brand-50 dark:bg-brand-950/30 border-brand-200 dark:border-brand-900',
  rose: 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900',
  emerald: 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900',
}

const STAGE_TEXT: Record<string, string> = {
  amber: 'text-amber-700 dark:text-amber-400',
  brand: 'text-brand-700 dark:text-brand-400',
  rose: 'text-rose-700 dark:text-rose-400',
  emerald: 'text-emerald-700 dark:text-emerald-400',
}

export default function PromisesPage() {
  const { currentOrg } = useOrg()
  const { showToast } = useToast()
  const [promises, setPromises] = useState<PaymentPromise[]>([])
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const [hoverStage, setHoverStage] = useState<PromiseStage | null>(null)
  const [adding, setAdding] = useState(false)
  const [customers, setCustomers] = useState<Customer[]>([])
  const [newCustomerId, setNewCustomerId] = useState('')
  const [newAmount, setNewAmount] = useState('')
  const [newDate, setNewDate] = useState(new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10))
  const [newNotes, setNewNotes] = useState('')

  useEffect(() => {
    if (!currentOrg) return
    // Seed promises from real calls that have promise_amount
    Promise.all([getCalls(0, 200), getCustomers(0, 200)])
      .then(([calls, customers]) => {
        setCustomers(customers)
        const existing = paymentsApi.listPromises(currentOrg.id)
        if (existing.length === 0) {
          const fromCalls: PaymentPromise[] = calls
            .filter(c => c.promise_amount && c.promise_amount > 0)
            .map(c => {
              const customer = customers.find(cu => cu.id === c.customer_id)
              return {
                id: `seed_${c.id}`,
                customerId: c.customer_id,
                customerName: customer?.name || 'Unknown',
                customerPhone: customer?.phone || '',
                amount: c.promise_amount || 0,
                promisedDate: c.promise_date || new Date(Date.now() + 3 * 86400000).toISOString(),
                stage: c.outcome === 'already_paid' ? 'honored' : 'pending',
                callId: c.id,
                createdAt: c.created_at,
              }
            })
          paymentsApi.setPromises(currentOrg.id, fromCalls)
          setPromises(fromCalls)
        } else {
          setPromises(existing)
        }
      })
      .catch(() => {})
  }, [currentOrg])

  const grouped = useMemo(() => {
    return STAGES.reduce<Record<PromiseStage, PaymentPromise[]>>((acc, s) => {
      acc[s.id] = promises.filter(p => p.stage === s.id)
      return acc
    }, { pending: [], confirmed: [], broken: [], honored: [] })
  }, [promises])

  const totalsByStage = useMemo(() => {
    return STAGES.reduce<Record<PromiseStage, number>>((acc, s) => {
      acc[s.id] = grouped[s.id].reduce((sum, p) => sum + p.amount, 0)
      return acc
    }, { pending: 0, confirmed: 0, broken: 0, honored: 0 })
  }, [grouped])

  const onDrop = (stage: PromiseStage) => {
    if (!currentOrg || !draggedId) return
    const p = promises.find(x => x.id === draggedId)
    if (!p || p.stage === stage) return
    paymentsApi.movePromise(currentOrg.id, draggedId, stage)
    setPromises(prev => prev.map(x => x.id === draggedId ? { ...x, stage, movedAt: new Date().toISOString() } : x))
    logAudit('payment.promise_moved', {
      target: draggedId,
      targetLabel: p.customerName,
      meta: { from: p.stage, to: stage, amount: p.amount },
    })
    showToast(`Moved to "${stage}"`, 'success', `${p.customerName}'s promise updated.`)
    setDraggedId(null)
    setHoverStage(null)
  }

  const addPromise = () => {
    if (!currentOrg || !newCustomerId || !newAmount) return
    const customer = customers.find(c => c.id === newCustomerId)
    if (!customer) return
    paymentsApi.addPromise(currentOrg.id, {
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      amount: Number(newAmount),
      promisedDate: new Date(newDate).toISOString(),
      stage: 'pending',
      notes: newNotes || undefined,
    })
    setPromises(paymentsApi.listPromises(currentOrg.id))
    showToast('Promise added', 'success')
    setAdding(false)
    setNewCustomerId(''); setNewAmount(''); setNewNotes('')
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <Link href="/payments" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft size={14} /> Back to payments
      </Link>

      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <KanbanIcon size={24} className="text-brand-500" />
            Promise-to-pay tracker
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Drag cards across columns as promises move through their lifecycle. Updates are audit-logged.
          </p>
        </div>
        <button onClick={() => setAdding(true)} className="btn-primary">
          <Plus size={14} /> Add promise
        </button>
      </div>

      {/* Kanban */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {STAGES.map(stage => {
          const items = grouped[stage.id]
          const Icon = stage.icon
          return (
            <div
              key={stage.id}
              onDragOver={(e) => { e.preventDefault(); setHoverStage(stage.id) }}
              onDragLeave={() => setHoverStage(s => s === stage.id ? null : s)}
              onDrop={() => onDrop(stage.id)}
              className={cn(
                'rounded-2xl border p-3 flex flex-col min-h-[450px] transition-all',
                STAGE_BG[stage.color],
                hoverStage === stage.id && 'ring-2 ring-brand-500 ring-offset-2 ring-offset-[var(--bg)]'
              )}
            >
              <div className="flex items-center justify-between mb-1 px-1">
                <div className="flex items-center gap-2">
                  <Icon size={15} className={STAGE_TEXT[stage.color]} />
                  <p className={cn('font-display font-bold text-sm', STAGE_TEXT[stage.color])}>{stage.label}</p>
                </div>
                <span className={cn('text-[10px] font-bold tabular-nums', STAGE_TEXT[stage.color])}>{items.length}</span>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 px-1 mb-3">{stage.desc}</p>
              <div className="space-y-2 flex-1 overflow-y-auto">
                {items.length === 0 ? (
                  <div className="text-center text-xs text-slate-400 py-6">Drop a card here</div>
                ) : items.map(p => (
                  <KanbanCard key={p.id} promise={p} onDragStart={setDraggedId} />
                ))}
              </div>
              <div className="mt-3 pt-3 border-t border-current opacity-40 text-[10px] font-semibold text-right">
                {formatCurrency(totalsByStage[stage.id])}
              </div>
            </div>
          )
        })}
      </div>

      {/* Add modal */}
      {adding && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setAdding(false)}>
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white mb-1">Add a promise</h2>
            <p className="text-xs text-slate-500 mb-5">Manually record a promise made offline (e.g., over a human call).</p>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Borrower</label>
                <select value={newCustomerId} onChange={e => setNewCustomerId(e.target.value)} className="input text-sm">
                  <option value="">Pick a customer…</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.name} · {c.phone}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Amount (₹)</label>
                  <input type="number" value={newAmount} onChange={e => setNewAmount(e.target.value)} className="input text-sm" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Due date</label>
                  <input type="date" value={newDate} onChange={e => setNewDate(e.target.value)} className="input text-sm" />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Notes</label>
                <textarea value={newNotes} onChange={e => setNewNotes(e.target.value)} rows={2} className="input text-sm" placeholder="Optional context…" />
              </div>
            </div>

            <div className="flex items-center gap-2 mt-5 justify-end">
              <button onClick={() => setAdding(false)} className="btn-secondary text-sm">Cancel</button>
              <button onClick={addPromise} disabled={!newCustomerId || !newAmount} className="btn-primary text-sm disabled:opacity-50">
                Add promise
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
