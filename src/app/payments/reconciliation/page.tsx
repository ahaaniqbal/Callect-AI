'use client'
import { useEffect, useState, useMemo, useRef } from 'react'
import Link from 'next/link'
import { ArrowLeft, Wallet, Upload, Zap, Check, X, AlertTriangle, FileSpreadsheet, RefreshCw } from 'lucide-react'
import { paymentsApi, type PaymentPromise, type BankReceipt } from '@/lib/mocks/payments'
import { useOrg } from '@/lib/org'
import { useToast } from '@/lib/toast'
import { logAudit } from '@/lib/audit'
import { formatCurrency, formatDate, cn } from '@/lib/utils'
import { uid } from '@/lib/mocks/db'

export default function ReconciliationPage() {
  const { currentOrg } = useOrg()
  const { showToast } = useToast()
  const fileRef = useRef<HTMLInputElement>(null)
  const [promises, setPromises] = useState<PaymentPromise[]>([])
  const [receipts, setReceipts] = useState<BankReceipt[]>([])
  const [running, setRunning] = useState(false)

  useEffect(() => {
    if (!currentOrg) return
    setPromises(paymentsApi.listPromises(currentOrg.id))
    setReceipts(paymentsApi.listReceipts(currentOrg.id))
  }, [currentOrg])

  const unhonoured = useMemo(() => promises.filter(p => p.stage !== 'honored'), [promises])
  const matchedCount = receipts.filter(r => r.matchedPromiseId).length
  const unmatchedCount = receipts.length - matchedCount

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result || '')
      const lines = text.split(/\r?\n/).slice(1).filter(Boolean)  // skip header
      const parsed: BankReceipt[] = lines.map((line) => {
        const cols = line.split(',').map(c => c.trim().replace(/^"|"$/g, ''))
        return {
          id: uid('rcp'),
          utr: cols[0] || `UTR${Math.floor(Math.random() * 1e12)}`,
          amount: Number(cols[1] || 0),
          payerName: cols[2] || 'Unknown',
          receivedAt: cols[3] || new Date().toISOString(),
        }
      }).filter(r => r.amount > 0)
      const merged = [...receipts, ...parsed]
      paymentsApi.setReceipts(currentOrg!.id, merged)
      setReceipts(merged)
      showToast(`Imported ${parsed.length} receipts`, 'success', 'Click Auto-match to reconcile.')
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const generateMock = () => {
    if (!currentOrg) return
    // Generate plausible receipts that approximately match some promises
    const mock: BankReceipt[] = unhonoured.slice(0, 8).map(p => ({
      id: uid('rcp'),
      utr: `UTR${Math.floor(Math.random() * 1e12)}`,
      amount: p.amount + (Math.random() > 0.6 ? Math.floor((Math.random() - 0.5) * 10) : 0),  // mostly exact, sometimes ±5
      payerName: p.customerName,
      receivedAt: new Date(Date.now() - Math.floor(Math.random() * 4) * 86400000).toISOString(),
    }))
    // Add a couple of unmatched ones
    mock.push({ id: uid('rcp'), utr: `UTR${Math.floor(Math.random() * 1e12)}`, amount: 5000, payerName: 'UNKNOWN PAYER', receivedAt: new Date().toISOString() })
    const merged = [...receipts, ...mock]
    paymentsApi.setReceipts(currentOrg.id, merged)
    setReceipts(merged)
    showToast(`Generated ${mock.length} mock receipts`, 'success')
  }

  const autoMatch = () => {
    if (!currentOrg) return
    setRunning(true)
    setTimeout(() => {
      const updatedReceipts = receipts.map(r => {
        if (r.matchedPromiseId) return r
        const candidate = unhonoured.find(p => {
          // Match by amount ±10 INR and date ±2 days, and roughly same name (substring)
          const amtMatch = Math.abs(p.amount - r.amount) <= 10
          const promiseDate = new Date(p.promisedDate).getTime()
          const receivedDate = new Date(r.receivedAt).getTime()
          const dayDiff = Math.abs(promiseDate - receivedDate) / (1000 * 3600 * 24)
          const nameMatch = r.payerName.toLowerCase().includes(p.customerName.toLowerCase().split(' ')[0]) ||
                            p.customerName.toLowerCase().includes(r.payerName.toLowerCase().split(' ')[0])
          return amtMatch && dayDiff <= 5 && (nameMatch || dayDiff <= 1)
        })
        return candidate ? { ...r, matchedPromiseId: candidate.id } : r
      })

      // Mark matched promises as honored
      const matchedPromiseIds = new Set(updatedReceipts.filter(r => r.matchedPromiseId).map(r => r.matchedPromiseId))
      const updatedPromises = promises.map(p => matchedPromiseIds.has(p.id) ? { ...p, stage: 'honored' as const, movedAt: new Date().toISOString() } : p)

      paymentsApi.setReceipts(currentOrg.id, updatedReceipts)
      paymentsApi.setPromises(currentOrg.id, updatedPromises)
      setReceipts(updatedReceipts)
      setPromises(updatedPromises)

      const newlyMatched = updatedReceipts.filter(r => r.matchedPromiseId).length - matchedCount
      logAudit('payment.reconciled', { meta: { matched: newlyMatched, total: updatedReceipts.length } })
      showToast(`Auto-match complete`, 'success', `${newlyMatched} new matches found.`)
      setRunning(false)
    }, 800)
  }

  const reset = () => {
    if (!currentOrg) return
    paymentsApi.setReceipts(currentOrg.id, [])
    setReceipts([])
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <Link href="/payments" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft size={14} /> Back to payments
      </Link>

      <div>
        <h1 className="page-title flex items-center gap-2">
          <Wallet size={24} className="text-emerald-500" />
          Reconciliation
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Upload your bank receipt CSV (UTR, amount, payer, date) and auto-match against promised payments.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Open promises</p>
          <p className="text-2xl font-display font-bold text-amber-600 mt-1">{unhonoured.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Receipts loaded</p>
          <p className="text-2xl font-display font-bold text-slate-900 dark:text-white mt-1">{receipts.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Matched</p>
          <p className="text-2xl font-display font-bold text-emerald-600 mt-1">{matchedCount}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Unmatched</p>
          <p className="text-2xl font-display font-bold text-rose-600 mt-1">{unmatchedCount}</p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="card p-4 flex flex-wrap items-center gap-3">
        <button onClick={() => fileRef.current?.click()} className="btn-secondary">
          <Upload size={14} /> Upload CSV
        </button>
        <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={onFile} className="hidden" />
        <button onClick={generateMock} className="btn-secondary">
          <FileSpreadsheet size={14} /> Generate sample receipts
        </button>
        <button onClick={autoMatch} disabled={running || receipts.length === 0} className="btn-primary disabled:opacity-40">
          {running ? <RefreshCw size={14} className="animate-spin" /> : <Zap size={14} />}
          {running ? 'Matching…' : 'Auto-match'}
        </button>
        {receipts.length > 0 && (
          <button onClick={reset} className="btn-danger ml-auto">
            <X size={14} /> Clear receipts
          </button>
        )}
        <p className="text-[11px] text-slate-400 ml-auto">CSV columns: utr, amount, payer_name, date</p>
      </div>

      {/* Two columns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Promises */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              Open promises ({unhonoured.length})
              <span className="text-xs font-mono text-slate-400 font-normal">to reconcile</span>
            </h2>
          </div>
          <div className="max-h-[500px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {unhonoured.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-400">All promises reconciled 🎉</div>
            ) : unhonoured.map(p => (
              <div key={p.id} className="px-5 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{p.customerName}</p>
                  <p className="text-xs text-slate-400 mt-0.5">Due {formatDate(p.promisedDate)} · <span className={cn('uppercase tracking-wider font-semibold', p.stage === 'broken' ? 'text-rose-500' : 'text-amber-600')}>{p.stage}</span></p>
                </div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">{formatCurrency(p.amount)}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Receipts */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              Bank receipts ({receipts.length})
              <span className="text-xs font-mono text-slate-400 font-normal">from upload</span>
            </h2>
          </div>
          <div className="max-h-[500px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {receipts.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-400">
                <Wallet size={24} className="mx-auto mb-2 opacity-30" />
                Upload a CSV or generate sample receipts.
              </div>
            ) : receipts.map(r => {
              const match = promises.find(p => p.id === r.matchedPromiseId)
              return (
                <div key={r.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={cn(
                      'w-7 h-7 rounded-lg flex items-center justify-center shrink-0',
                      match ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                    )}>
                      {match ? <Check size={13} /> : <AlertTriangle size={13} />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{r.payerName}</p>
                      <p className="text-xs text-slate-400 font-mono truncate">{r.utr} · {formatDate(r.receivedAt)}</p>
                      {match && <p className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-0.5">→ matched to {match.customerName}</p>}
                    </div>
                  </div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white shrink-0">{formatCurrency(r.amount)}</p>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
