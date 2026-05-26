'use client'
import { useEffect, useState } from 'react'
import { FileText, Download, Calendar, Mail, Plus, X, Power, Trash2, FileSpreadsheet, FileType } from 'lucide-react'
import { reportsApi, type ScheduledReport } from '@/lib/mocks/reports'
import { getCustomers, getCalls, getDashboard } from '@/lib/api'
import { getAuditEntries } from '@/lib/audit'
import { useOrg } from '@/lib/org'
import { useToast } from '@/lib/toast'
import { logAudit } from '@/lib/audit'
import { toCsv, download } from '@/lib/csv'
import { formatCurrency, formatDate, cn } from '@/lib/utils'

const REPORT_TYPES: { value: ScheduledReport['type']; label: string; desc: string }[] = [
  { value: 'recovery_summary', label: 'Recovery summary', desc: 'Calls, conversions, recovered amount' },
  { value: 'compliance', label: 'Compliance digest', desc: 'DNC blocks, hour violations, phrase hits' },
  { value: 'campaign_performance', label: 'Campaign performance', desc: 'Per-campaign breakdown' },
  { value: 'audit_export', label: 'Audit log export', desc: 'Full audit trail for the period' },
]

export default function ReportsPage() {
  const { currentOrg } = useOrg()
  const { showToast, showError } = useToast()
  const [reports, setReports] = useState<ScheduledReport[]>([])
  const [creating, setCreating] = useState(false)
  const [generating, setGenerating] = useState<string | null>(null)

  // New form
  const [name, setName] = useState('')
  const [type, setType] = useState<ScheduledReport['type']>('recovery_summary')
  const [frequency, setFrequency] = useState<ScheduledReport['frequency']>('daily')
  const [format, setFormat] = useState<ScheduledReport['format']>('csv')
  const [recipients, setRecipients] = useState('')

  useEffect(() => {
    if (!currentOrg) return
    setReports(reportsApi.list(currentOrg.id))
  }, [currentOrg])

  const refresh = () => {
    if (currentOrg) setReports(reportsApi.list(currentOrg.id))
  }

  const create = () => {
    if (!currentOrg || !name.trim()) return
    reportsApi.add(currentOrg.id, {
      name,
      type,
      frequency,
      format,
      recipients: recipients.split(',').map(r => r.trim()).filter(Boolean),
      active: true,
    })
    logAudit('report.scheduled', { targetLabel: name, meta: { type, frequency, format } })
    showToast('Report scheduled', 'success', `${name} will run ${frequency}.`)
    refresh()
    setCreating(false)
    setName(''); setRecipients('')
  }

  const generateNow = async (report: ScheduledReport) => {
    if (!currentOrg) return
    setGenerating(report.id)
    try {
      if (report.type === 'recovery_summary') {
        const [customers, calls, dashboard] = await Promise.all([getCustomers(0, 200), getCalls(0, 200), getDashboard().catch(() => null)])
        if (report.format === 'csv') {
          const rows = customers.map(c => ({
            customer_id: c.id, name: c.name, phone: c.phone,
            loan_account: c.loan_account_number,
            outstanding: c.outstanding_amount, dpd: c.days_past_due,
            risk: c.risk_level, total_calls: c.total_calls_made,
            last_outcome: c.last_call_outcome || '',
          }))
          download(`recovery-summary-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows))
        } else {
          openPrintableReport('Recovery Summary', renderSummary(customers, calls, dashboard))
        }
      } else if (report.type === 'audit_export') {
        const entries = getAuditEntries(currentOrg.id)
        const rows = entries.map(e => ({
          timestamp: e.createdAt,
          actor: e.actorName,
          role: e.actorRole,
          action: e.action,
          target: e.targetLabel || e.target || '',
        }))
        download(`audit-log-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows))
      } else if (report.type === 'compliance') {
        const customers = await getCustomers(0, 200)
        const rows = customers.map(c => ({
          name: c.name, phone: c.phone,
          dnc: c.is_dnc ? 'YES' : 'NO',
          consent: c.consent_given ? 'YES' : 'NO',
          loan_account: c.loan_account_number,
        }))
        download(`compliance-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows))
      } else {
        // campaign_performance — open print
        openPrintableReport('Campaign Performance', '<p>Per-campaign breakdown for ' + currentOrg.name + '</p>')
      }
      logAudit('report.generated', { targetLabel: report.name, meta: { type: report.type, format: report.format } })
      showToast('Report generated', 'success', `${report.name} ready.`)
    } catch (e) {
      showError(e)
    } finally {
      setGenerating(null)
    }
  }

  const toggle = (id: string) => {
    if (!currentOrg) return
    reportsApi.toggle(currentOrg.id, id)
    refresh()
  }

  const remove = (id: string) => {
    if (!currentOrg) return
    reportsApi.remove(currentOrg.id, id)
    refresh()
    showToast('Schedule removed', 'info')
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <FileText size={24} className="text-brand-500" />
            Reports
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Schedule recurring reports or generate one-off exports. CSV downloads instantly, PDF opens a print-ready page.
          </p>
        </div>
        <button onClick={() => setCreating(true)} className="btn-primary">
          <Plus size={14} /> Schedule report
        </button>
      </div>

      {/* Quick exports */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        {REPORT_TYPES.map(r => (
          <button
            key={r.value}
            onClick={() => generateNow({ id: 'oneoff', name: r.label, type: r.value, frequency: 'daily', format: 'csv', recipients: [], active: true, createdAt: '' })}
            className="card p-4 text-left hover:border-brand-300 transition-all"
            disabled={generating !== null}
          >
            <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/40 flex items-center justify-center mb-3">
              <Download size={16} className="text-brand-500" />
            </div>
            <p className="font-semibold text-sm text-slate-900 dark:text-white">{r.label}</p>
            <p className="text-xs text-slate-400 mt-0.5">{r.desc}</p>
            <p className="text-[10px] uppercase tracking-wider text-brand-500 font-bold mt-3">Download CSV →</p>
          </button>
        ))}
      </div>

      {/* Scheduled */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">Scheduled reports ({reports.length})</h2>
        </div>
        {reports.length === 0 ? (
          <div className="p-10 text-center text-slate-400 text-sm">
            No scheduled reports yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {reports.map(r => (
              <div key={r.id} className="px-5 py-3 flex items-center gap-4 flex-wrap">
                <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center', r.active ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600' : 'bg-slate-100 dark:bg-slate-800 text-slate-400')}>
                  {r.format === 'csv' ? <FileSpreadsheet size={14} /> : <FileType size={14} />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{r.name}</p>
                  <div className="flex items-center gap-3 text-xs text-slate-400 mt-0.5 flex-wrap">
                    <span className="capitalize">{r.type.replace(/_/g, ' ')}</span>
                    <span className="flex items-center gap-1"><Calendar size={11} /> {r.frequency}</span>
                    <span className="uppercase font-mono">{r.format}</span>
                    {r.recipients.length > 0 && <span className="flex items-center gap-1"><Mail size={11} /> {r.recipients.length} recipient{r.recipients.length > 1 ? 's' : ''}</span>}
                    {r.lastGeneratedAt && <span>Last: {formatDate(r.lastGeneratedAt)}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => generateNow(r)}
                    disabled={generating === r.id}
                    className="btn-secondary text-xs"
                  >
                    {generating === r.id ? '…' : <Download size={13} />}
                    {generating === r.id ? 'Generating' : 'Generate now'}
                  </button>
                  <button
                    onClick={() => toggle(r.id)}
                    className={cn('p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800', r.active ? 'text-emerald-500' : 'text-slate-400')}
                    title={r.active ? 'Pause' : 'Resume'}
                  >
                    <Power size={14} />
                  </button>
                  <button onClick={() => remove(r.id)} className="p-2 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-400 hover:text-rose-500">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create modal */}
      {creating && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setCreating(false)}>
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Schedule a report</h2>
              <button onClick={() => setCreating(false)} className="p-1 rounded-lg hover:bg-slate-100"><X size={14} /></button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Name</label>
                <input value={name} onChange={e => setName(e.target.value)} placeholder="Weekly summary for execs" className="input text-sm" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Type</label>
                <select value={type} onChange={e => setType(e.target.value as any)} className="input text-sm">
                  {REPORT_TYPES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Frequency</label>
                  <select value={frequency} onChange={e => setFrequency(e.target.value as any)} className="input text-sm">
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Format</label>
                  <select value={format} onChange={e => setFormat(e.target.value as any)} className="input text-sm">
                    <option value="csv">CSV</option>
                    <option value="pdf">PDF</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Recipients (comma-separated)</label>
                <input value={recipients} onChange={e => setRecipients(e.target.value)} placeholder="ops@bank.com, ceo@bank.com" className="input text-sm" />
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-5">
              <button onClick={() => setCreating(false)} className="btn-secondary text-sm">Cancel</button>
              <button onClick={create} disabled={!name.trim()} className="btn-primary text-sm disabled:opacity-50">
                <Plus size={13} /> Schedule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function renderSummary(customers: any[], calls: any[], dashboard: any) {
  const totalOutstanding = customers.reduce((s, c) => s + c.outstanding_amount, 0)
  const callsToday = calls.filter(c => {
    const d = new Date(c.created_at)
    return d.toDateString() === new Date().toDateString()
  }).length
  return `
    <h2>Top metrics</h2>
    <ul>
      <li>Total customers: <b>${customers.length}</b></li>
      <li>Total outstanding: <b>${formatCurrency(totalOutstanding)}</b></li>
      <li>Calls today: <b>${callsToday}</b></li>
      <li>Recovery rate: <b>${dashboard?.outcomes?.recovery_rate_percent ?? '—'}%</b></li>
      <li>High-risk borrowers: <b>${customers.filter(c => c.risk_level === 'high' || c.risk_level === 'critical').length}</b></li>
    </ul>
  `
}

function openPrintableReport(title: string, html: string) {
  const w = window.open('', '_blank')
  if (!w) return
  w.document.write(`
    <!doctype html>
    <html><head>
      <title>${title}</title>
      <style>
        body { font-family: 'Inter', system-ui, sans-serif; max-width: 720px; margin: 40px auto; padding: 24px; color: #0f172a; }
        h1 { color: #0c8fe7; border-bottom: 2px solid #e2e8f0; padding-bottom: 12px; }
        h2 { color: #334155; margin-top: 32px; }
        ul { padding-left: 0; list-style: none; }
        li { padding: 8px 0; border-bottom: 1px solid #f1f5f9; }
        b { color: #0c8fe7; }
        .footer { margin-top: 48px; padding-top: 16px; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 12px; }
        @media print { body { padding: 0; } }
      </style>
    </head><body>
      <h1>${title}</h1>
      <p style="color: #64748b; font-size: 14px;">Generated on ${new Date().toLocaleString('en-IN')}</p>
      ${html}
      <div class="footer">LoanRecovery AI — Confidential</div>
      <script>setTimeout(() => window.print(), 300)</script>
    </body></html>
  `)
  w.document.close()
}
