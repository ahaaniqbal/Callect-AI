'use client'
import { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import { ArrowLeft, ShieldOff, Search, Plus, X, Upload, Trash2, AlertTriangle, User } from 'lucide-react'
import { getCustomers, updateCustomer, type Customer } from '@/lib/api'
import { complianceApi, type DncEntry } from '@/lib/mocks/compliance'
import { useOrg } from '@/lib/org'
import { useAuth } from '@/lib/auth'
import { useToast } from '@/lib/toast'
import { logAudit } from '@/lib/audit'
import { formatDate, cn } from '@/lib/utils'

export default function DncPage() {
  const { currentOrg } = useOrg()
  const { session } = useAuth()
  const { showToast, showError } = useToast()
  const [customers, setCustomers] = useState<Customer[]>([])
  const [extras, setExtras] = useState<DncEntry[]>([])
  const [search, setSearch] = useState('')
  const [bulkText, setBulkText] = useState('')
  const [bulkReason, setBulkReason] = useState('Borrower request')
  const [loading, setLoading] = useState(true)

  const load = async () => {
    if (!currentOrg) return
    setLoading(true)
    try {
      const c = await getCustomers(0, 200)
      setCustomers(c)
      setExtras(complianceApi.listExtraDnc(currentOrg.id))
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [currentOrg])

  // Unified DNC list: customers marked DNC + extra entries
  const dncList = useMemo(() => {
    const fromCustomers = customers.filter(c => c.is_dnc).map(c => ({
      phone: c.phone,
      reason: 'Marked via customer record',
      addedAt: c.created_at,
      addedBy: 'System',
      customerId: c.id,
      customerName: c.name,
    }))
    const extra = extras.map(e => ({ ...e, customerId: null, customerName: null as string | null }))
    return [...fromCustomers, ...extra].filter(d => {
      if (!search.trim()) return true
      const q = search.toLowerCase()
      return d.phone.includes(q) || (d.customerName?.toLowerCase().includes(q) ?? false) || d.reason.toLowerCase().includes(q)
    })
  }, [customers, extras, search])

  const addBulk = () => {
    if (!currentOrg || !bulkText.trim()) return
    const phones = bulkText.split(/[\s,\n]+/).map(p => p.trim()).filter(Boolean)
    let added = 0
    phones.forEach(p => {
      if (!extras.some(e => e.phone === p) && !customers.some(c => c.phone === p && c.is_dnc)) {
        complianceApi.addExtraDnc(currentOrg.id, p, bulkReason, session?.user.name || 'Unknown')
        added++
      }
    })
    setExtras(complianceApi.listExtraDnc(currentOrg.id))
    if (added > 0) {
      logAudit('compliance.bulk_dnc_add', { meta: { count: added, reason: bulkReason } })
      showToast('DNC list updated', 'success', `Added ${added} number${added > 1 ? 's' : ''} to DNC.`)
    } else {
      showToast('No new entries', 'info', 'All numbers were already on the list.')
    }
    setBulkText('')
  }

  const removeEntry = async (entry: { phone: string; customerId?: string | null }) => {
    if (!currentOrg) return
    try {
      if (entry.customerId) {
        await updateCustomer(entry.customerId, { is_dnc: false })
        logAudit('customer.dnc_removed', { target: entry.customerId, targetLabel: entry.phone })
      } else {
        complianceApi.removeExtraDnc(currentOrg.id, entry.phone)
        logAudit('customer.dnc_removed', { targetLabel: entry.phone })
      }
      showToast('Removed from DNC', 'success')
      load()
    } catch (err) {
      showError(err)
    }
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <Link href="/compliance" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft size={14} /> Back to compliance
      </Link>

      <div>
        <h1 className="page-title flex items-center gap-2">
          <ShieldOff size={24} className="text-rose-500" />
          Do Not Call list
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Numbers on this list will never receive automated calls. Every block is audit-logged.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Total DNC</p>
          <p className="text-2xl font-display font-bold text-slate-900 dark:text-white mt-1">{dncList.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">From customers</p>
          <p className="text-2xl font-display font-bold text-slate-900 dark:text-white mt-1">{customers.filter(c => c.is_dnc).length}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Standalone entries</p>
          <p className="text-2xl font-display font-bold text-slate-900 dark:text-white mt-1">{extras.length}</p>
        </div>
      </div>

      {/* Bulk add */}
      <div className="card p-5">
        <div className="flex items-center gap-2 mb-3">
          <Upload size={15} className="text-brand-500" />
          <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">Bulk add numbers</h2>
        </div>
        <p className="text-xs text-slate-500 mb-3">Paste phone numbers separated by commas, spaces, or newlines.</p>
        <textarea
          value={bulkText}
          onChange={e => setBulkText(e.target.value)}
          rows={3}
          placeholder="+919876543210, +919811223344, +919900112233"
          className="input font-mono text-sm"
        />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <select value={bulkReason} onChange={e => setBulkReason(e.target.value)} className="input max-w-[220px]">
            <option>Borrower request</option>
            <option>Legal notice received</option>
            <option>Disputed loan</option>
            <option>Wrong number</option>
            <option>Other</option>
          </select>
          <button onClick={addBulk} disabled={!bulkText.trim()} className="btn-primary disabled:opacity-50">
            <Plus size={14} /> Add to DNC
          </button>
        </div>
      </div>

      {/* List */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">DNC entries ({dncList.length})</h2>
          <div className="relative w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search phone, name, reason…"
              className="input pl-9 py-2 text-sm"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-slate-400 text-sm">Loading DNC list…</div>
        ) : dncList.length === 0 ? (
          <div className="p-10 text-center text-slate-400">
            <ShieldOff size={28} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">No DNC entries match your search.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {dncList.map(d => (
              <div key={`${d.phone}-${d.addedAt}`} className="px-5 py-3 flex items-center gap-4">
                <div className="w-9 h-9 rounded-lg bg-rose-50 dark:bg-rose-950/40 flex items-center justify-center">
                  <ShieldOff size={14} className="text-rose-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-mono text-sm font-semibold text-slate-900 dark:text-white">{d.phone}</p>
                    {d.customerName && (
                      <span className="text-xs text-slate-500 flex items-center gap-1">
                        <User size={11} /> {d.customerName}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {d.reason} · Added by {d.addedBy} on {formatDate(d.addedAt)}
                  </p>
                </div>
                {d.customerId ? (
                  <Link href={`/customers/${d.customerId}`} className="text-xs text-brand-500 hover:text-brand-600 font-medium">
                    View customer
                  </Link>
                ) : null}
                <button onClick={() => removeEntry(d)} className="p-2 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-400 hover:text-rose-500">
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
