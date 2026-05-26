'use client'
import { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import { ArrowLeft, MessageCircle, Search, Send, Save, Sparkles, Plus, Trash2, Smartphone } from 'lucide-react'
import { getCustomers, type Customer } from '@/lib/api'
import { paymentsApi, type WhatsAppTemplate } from '@/lib/mocks/payments'
import { useOrg } from '@/lib/org'
import { useToast } from '@/lib/toast'
import { logAudit } from '@/lib/audit'
import { formatCurrency, cn } from '@/lib/utils'

const VARIABLES = ['{{name}}', '{{amount}}', '{{account}}', '{{link}}', '{{bank}}', '{{dpd}}']

export default function WhatsAppPage() {
  const { currentOrg } = useOrg()
  const { showToast } = useToast()
  const [customers, setCustomers] = useState<Customer[]>([])
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>([])
  const [selectedTpl, setSelectedTpl] = useState<WhatsAppTemplate | null>(null)
  const [body, setBody] = useState('')
  const [customerSearch, setCustomerSearch] = useState('')
  const [customerId, setCustomerId] = useState('')
  const [savingNew, setSavingNew] = useState(false)
  const [newName, setNewName] = useState('')
  const [newLang, setNewLang] = useState('hi-IN')

  useEffect(() => {
    if (!currentOrg) return
    getCustomers(0, 100).then(setCustomers).catch(() => {})
    const tpls = paymentsApi.listTemplates(currentOrg.id)
    setTemplates(tpls)
    if (tpls.length > 0) {
      setSelectedTpl(tpls[0])
      setBody(tpls[0].body)
    }
  }, [currentOrg])

  const customer = useMemo(() => customers.find(c => c.id === customerId), [customers, customerId])

  const filteredCustomers = useMemo(() => {
    if (!customerSearch.trim()) return customers.slice(0, 10)
    const q = customerSearch.toLowerCase()
    return customers.filter(c =>
      c.name.toLowerCase().includes(q) || c.phone.includes(customerSearch)
    ).slice(0, 10)
  }, [customers, customerSearch])

  const previewBody = useMemo(() => {
    if (!customer) return body
    return body
      .replace(/\{\{name\}\}/g, customer.name.split(' ')[0])
      .replace(/\{\{amount\}\}/g, customer.outstanding_amount.toLocaleString('en-IN'))
      .replace(/\{\{account\}\}/g, customer.loan_account_number)
      .replace(/\{\{link\}\}/g, `https://rzp.io/i/rzp_test_${customer.id.slice(-8)}`)
      .replace(/\{\{bank\}\}/g, currentOrg?.name || 'Your bank')
      .replace(/\{\{dpd\}\}/g, String(customer.days_past_due))
  }, [body, customer, currentOrg])

  const insertVar = (v: string) => {
    setBody(b => b + ' ' + v)
  }

  const selectTpl = (tpl: WhatsAppTemplate) => {
    setSelectedTpl(tpl)
    setBody(tpl.body)
  }

  const saveTemplate = () => {
    if (!currentOrg || !newName.trim()) return
    const tpl = paymentsApi.addTemplate(currentOrg.id, { name: newName, language: newLang, body })
    setTemplates(paymentsApi.listTemplates(currentOrg.id))
    setSelectedTpl(tpl)
    setSavingNew(false)
    setNewName('')
    showToast('Template saved', 'success')
  }

  const send = () => {
    if (!customer || !body) return
    // wa.me requires phone without + and with country code
    const phone = customer.phone.replace(/[^\d]/g, '')
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(previewBody)}`
    window.open(url, '_blank', 'noopener')
    logAudit('payment.whatsapp_sent', {
      target: customer.id,
      targetLabel: customer.name,
      meta: { phone: customer.phone, templateName: selectedTpl?.name, language: selectedTpl?.language },
    })
    showToast('Opening WhatsApp…', 'success', `Sending to ${customer.name}`)
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <Link href="/payments" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft size={14} /> Back to payments
      </Link>

      <div>
        <h1 className="page-title flex items-center gap-2">
          <MessageCircle size={24} className="text-emerald-500" />
          WhatsApp template sender
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Build a template, pick a borrower, click send — opens WhatsApp with the prefilled message.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Templates */}
        <div className="card p-5 lg:col-span-1">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">Templates</h2>
            <button onClick={() => setSavingNew(true)} className="btn-secondary text-xs">
              <Plus size={13} /> New
            </button>
          </div>
          <div className="space-y-1.5">
            {templates.map(t => (
              <button
                key={t.id}
                onClick={() => selectTpl(t)}
                className={cn(
                  'w-full text-left px-3 py-2.5 rounded-xl transition-colors',
                  selectedTpl?.id === t.id
                    ? 'bg-brand-50 dark:bg-brand-950/40 ring-1 ring-brand-300 dark:ring-brand-800'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                )}
              >
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-sm text-slate-900 dark:text-white">{t.name}</p>
                  <span className="text-[10px] font-mono text-slate-400">{t.language}</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{t.body.slice(0, 60)}…</p>
              </button>
            ))}
          </div>
        </div>

        {/* Editor */}
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">Message body</h2>
            <div className="flex flex-wrap gap-1">
              {VARIABLES.map(v => (
                <button
                  key={v}
                  onClick={() => insertVar(v)}
                  className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-brand-100 dark:hover:bg-brand-950/40 text-slate-600 dark:text-slate-300 hover:text-brand-600"
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
          <textarea
            value={body}
            onChange={e => setBody(e.target.value)}
            rows={10}
            className="input font-mono text-sm leading-relaxed"
            placeholder="Hello {{name}}, your payment of ₹{{amount}} is due. Pay now: {{link}}"
          />
          <p className="text-[10px] text-slate-400 mt-1.5">{body.length} characters · WhatsApp allows ~4000</p>

          {savingNew && (
            <div className="mt-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-900 flex flex-wrap gap-2 items-center">
              <input
                value={newName}
                onChange={e => setNewName(e.target.value)}
                placeholder="Template name"
                className="input flex-1 min-w-[180px] text-sm"
              />
              <select value={newLang} onChange={e => setNewLang(e.target.value)} className="input max-w-[140px] text-sm">
                <option value="hi-IN">Hindi</option>
                <option value="en-IN">English</option>
                <option value="ta-IN">Tamil</option>
                <option value="te-IN">Telugu</option>
                <option value="mr-IN">Marathi</option>
                <option value="bn-IN">Bengali</option>
              </select>
              <button onClick={saveTemplate} disabled={!newName.trim()} className="btn-primary text-sm disabled:opacity-50">
                <Save size={13} /> Save
              </button>
              <button onClick={() => setSavingNew(false)} className="btn-secondary text-sm">Cancel</button>
            </div>
          )}
        </div>
      </div>

      {/* Send section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Customer picker */}
        <div className="card p-5">
          <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white mb-3">Pick recipient</h2>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 z-10" />
            <input
              value={customerSearch}
              onChange={e => setCustomerSearch(e.target.value)}
              placeholder="Search…"
              className="input pl-9 text-sm"
            />
          </div>
          <div className="mt-2 max-h-60 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
            {filteredCustomers.map(c => (
              <button
                key={c.id}
                onClick={() => setCustomerId(c.id)}
                className={cn(
                  'w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-sm',
                  customerId === c.id ? 'bg-brand-50 dark:bg-brand-950/40' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                )}
              >
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 dark:text-white truncate">{c.name}</p>
                  <p className="text-xs text-slate-400 font-mono truncate">{c.phone}</p>
                </div>
                <p className="text-xs font-semibold text-rose-600 shrink-0">{formatCurrency(c.outstanding_amount)}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Preview + send */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles size={14} className="text-amber-500" /> Preview
            </h2>
            <button
              onClick={send}
              disabled={!customer || !body}
              className="btn-primary disabled:opacity-40"
              style={{ backgroundColor: customer && body ? '#25D366' : undefined }}
            >
              <Send size={14} /> Send on WhatsApp
            </button>
          </div>

          {customer ? (
            <div className="bg-[#dcf8c6] dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2 text-emerald-700 dark:text-emerald-400 text-xs">
                <Smartphone size={12} />
                <span>To: <span className="font-semibold">{customer.name}</span> ({customer.phone})</span>
              </div>
              <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">{previewBody || '— no body —'}</p>
              <p className="text-[10px] text-slate-400 mt-3 text-right">✓✓ Preview</p>
            </div>
          ) : (
            <div className="bg-slate-50 dark:bg-slate-900 rounded-2xl p-8 text-center text-sm text-slate-400">
              Pick a recipient to preview the message
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
