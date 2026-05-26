'use client'
import { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { ArrowLeft, IndianRupee, Copy, Check, ExternalLink, Search, Trash2 } from 'lucide-react'
import { getCustomers, type Customer } from '@/lib/api'
import { paymentsApi, type PaymentLink } from '@/lib/mocks/payments'
import { useOrg } from '@/lib/org'
import { useToast } from '@/lib/toast'
import { logAudit } from '@/lib/audit'
import { formatCurrency, formatDate, cn } from '@/lib/utils'

const STATUS_COLORS: Record<PaymentLink['status'], string> = {
  pending: 'text-amber-600 bg-amber-50 dark:bg-amber-950/40',
  paid: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40',
  expired: 'text-slate-500 bg-slate-100 dark:bg-slate-800',
  cancelled: 'text-rose-600 bg-rose-50 dark:bg-rose-950/40',
}

export default function PaymentLinksPage() {
  const { currentOrg } = useOrg()
  const { showToast, showError } = useToast()
  const searchParams = useSearchParams()
  const preselectedId = searchParams?.get('customer')

  const [customers, setCustomers] = useState<Customer[]>([])
  const [links, setLinks] = useState<PaymentLink[]>([])
  const [customerSearch, setCustomerSearch] = useState('')
  const [customerId, setCustomerId] = useState('')
  const [amount, setAmount] = useState('')
  const [expiryDays, setExpiryDays] = useState(7)
  const [copied, setCopied] = useState<string | null>(null)

  useEffect(() => {
    if (!currentOrg) return
    getCustomers(0, 100).then(setCustomers).catch(() => {})
    setLinks(paymentsApi.listLinks(currentOrg.id))
  }, [currentOrg])

  useEffect(() => {
    if (preselectedId) setCustomerId(preselectedId)
  }, [preselectedId])

  const selected = useMemo(() => customers.find(c => c.id === customerId), [customers, customerId])

  // Auto-populate amount from outstanding when customer selected
  useEffect(() => {
    if (selected && !amount) setAmount(String(selected.outstanding_amount))
  }, [selected, amount])

  const filteredCustomers = useMemo(() => {
    if (!customerSearch.trim()) return customers.slice(0, 20)
    const q = customerSearch.toLowerCase()
    return customers.filter(c =>
      c.name.toLowerCase().includes(q) || c.phone.includes(customerSearch) || c.loan_account_number.toLowerCase().includes(q)
    ).slice(0, 20)
  }, [customers, customerSearch])

  const generate = () => {
    if (!currentOrg || !selected || !amount) return
    const expiresAt = new Date(Date.now() + expiryDays * 24 * 3600 * 1000).toISOString()
    const link = paymentsApi.createLink(currentOrg.id, {
      customerId: selected.id,
      customerName: selected.name,
      customerPhone: selected.phone,
      amount: Number(amount),
      expiresAt,
    })
    setLinks(paymentsApi.listLinks(currentOrg.id))
    logAudit('payment.link_generated', {
      target: selected.id,
      targetLabel: selected.name,
      meta: { amount: Number(amount), expiresAt, url: link.url },
    })
    // Mock: randomly mark some as paid after a delay (for demo)
    if (Math.random() > 0.6) {
      setTimeout(() => {
        paymentsApi.updateLinkStatus(currentOrg.id, link.id, 'paid')
        setLinks(paymentsApi.listLinks(currentOrg.id))
        showToast('Payment received!', 'success', `${selected.name} paid ${formatCurrency(Number(amount))}`)
      }, 8000)
    }
    showToast('Payment link created', 'success', 'URL copied — share via WhatsApp or SMS.')
    navigator.clipboard.writeText(link.url).catch(() => {})
    setCopied(link.id)
    setTimeout(() => setCopied(null), 2000)
    setAmount('')
  }

  const copy = (link: PaymentLink) => {
    navigator.clipboard.writeText(link.url)
    setCopied(link.id)
    setTimeout(() => setCopied(null), 2000)
    showToast('Link copied', 'success')
  }

  const cancel = (id: string) => {
    if (!currentOrg) return
    paymentsApi.updateLinkStatus(currentOrg.id, id, 'cancelled')
    setLinks(paymentsApi.listLinks(currentOrg.id))
    showToast('Link cancelled', 'info')
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <Link href="/payments" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft size={14} /> Back to payments
      </Link>

      <div>
        <h1 className="page-title flex items-center gap-2">
          <IndianRupee size={24} className="text-emerald-500" />
          Razorpay payment links
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Generate a tokenized payment URL for any borrower. Share via WhatsApp, SMS, or email.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Generator */}
        <div className="card p-6">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">Generate a link</h2>

          <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide mb-1.5 block">Borrower</label>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 z-10" />
            <input
              value={customerSearch}
              onChange={e => setCustomerSearch(e.target.value)}
              placeholder="Search by name, phone, or loan ID…"
              className="input pl-9 text-sm"
            />
          </div>
          <div className="mt-2 max-h-44 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
            {filteredCustomers.length === 0 ? (
              <div className="px-4 py-6 text-center text-xs text-slate-400">No matching borrowers</div>
            ) : filteredCustomers.map(c => (
              <button
                key={c.id}
                onClick={() => setCustomerId(c.id)}
                className={cn(
                  'w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-sm transition-colors',
                  customerId === c.id ? 'bg-brand-50 dark:bg-brand-950/40' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                )}
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-slate-900 dark:text-white truncate">{c.name}</p>
                  <p className="text-xs text-slate-400 font-mono truncate">{c.loan_account_number} · {c.phone}</p>
                </div>
                <p className="text-xs font-semibold text-rose-600 shrink-0">{formatCurrency(c.outstanding_amount)}</p>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 mt-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide mb-1.5 block">Amount (₹)</label>
              <input
                type="number"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                placeholder="0"
                className="input text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide mb-1.5 block">Expiry</label>
              <select value={expiryDays} onChange={e => setExpiryDays(Number(e.target.value))} className="input text-sm">
                <option value={1}>1 day</option>
                <option value={3}>3 days</option>
                <option value={7}>7 days</option>
                <option value={14}>14 days</option>
                <option value={30}>30 days</option>
              </select>
            </div>
          </div>

          <button
            onClick={generate}
            disabled={!selected || !amount}
            className="btn-primary w-full justify-center mt-4 disabled:opacity-40"
          >
            <IndianRupee size={14} /> Generate Razorpay link
          </button>

          {selected && (
            <div className="mt-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-900 text-xs text-slate-500">
              For <span className="font-semibold text-slate-700 dark:text-slate-300">{selected.name}</span> · Outstanding {formatCurrency(selected.outstanding_amount)}
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="space-y-3">
          {[
            { label: 'Total generated', value: links.length, color: 'brand' as const },
            { label: 'Pending', value: links.filter(l => l.status === 'pending').length, color: 'amber' as const },
            { label: 'Paid', value: links.filter(l => l.status === 'paid').length, color: 'emerald' as const },
            { label: 'Total collected', value: formatCurrency(links.filter(l => l.status === 'paid').reduce((s, l) => s + l.amount, 0)), color: 'emerald' as const },
          ].map(s => (
            <div key={s.label} className="card p-4 flex items-center justify-between">
              <p className="text-sm text-slate-500 dark:text-slate-400">{s.label}</p>
              <p className={cn(
                'text-xl font-display font-bold',
                s.color === 'emerald' && 'text-emerald-600',
                s.color === 'amber' && 'text-amber-600',
                s.color === 'brand' && 'text-brand-600',
              )}>{s.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Links list */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">Generated links ({links.length})</h2>
        </div>
        {links.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <IndianRupee size={28} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">No payment links yet. Generate your first one above.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {links.map(l => (
              <div key={l.id} className="px-5 py-3 flex items-center gap-4 flex-wrap">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">{l.customerName}</p>
                    <span className={cn('badge text-[10px] uppercase tracking-wider', STATUS_COLORS[l.status])}>
                      {l.status}
                    </span>
                  </div>
                  <a
                    href={l.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-mono text-brand-500 hover:text-brand-600 truncate block mt-0.5"
                  >
                    {l.url}
                  </a>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {formatCurrency(l.amount)} · expires {formatDate(l.expiresAt)} · created {formatDate(l.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => copy(l)}
                    className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
                    title="Copy URL"
                  >
                    {copied === l.id ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                  </button>
                  <a
                    href={l.url}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
                    title="Open"
                  >
                    <ExternalLink size={14} />
                  </a>
                  {l.status === 'pending' && (
                    <button
                      onClick={() => cancel(l.id)}
                      className="p-2 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-500 hover:text-rose-500"
                      title="Cancel"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
