'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import {
  Phone, ArrowLeft, AlertTriangle, CheckCircle2, X, Bot, Mic,
  ShieldOff, IndianRupee, ChevronRight
} from 'lucide-react'
import { getCustomer, getCalls, triggerCall, updateCustomer, getTranscript, Customer, Call, TranscriptEntry } from '@/lib/api'
import { formatCurrency, formatDate, outcomeLabel, cn } from '@/lib/utils'
import { useToast } from '@/lib/toast'
import { logAudit } from '@/lib/audit'

const RISK_BAND: Record<string, string> = {
  critical: 'text-error-darker bg-error-lighter',
  high:     'text-warning-darker bg-warning-lighter',
  medium:   'text-text-sub-600 bg-bg-weak-50',
  low:      'text-success-darker bg-success-lighter',
}

const OUTCOME_DOT: Record<string, string> = {
  promise_to_pay:     'bg-success-base',
  already_paid:       'bg-primary-darker',
  refused:            'bg-error-base',
  escalated:          'bg-warning-base',
  callback_requested: 'bg-information-base',
  abusive:            'bg-error-darker',
}

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { showError, showToast } = useToast()

  const [customer, setCustomer] = useState<Customer | null>(null)
  const [calls, setCalls] = useState<Call[]>([])
  const [loading, setLoading] = useState(true)
  const [calling, setCalling] = useState(false)
  const [selectedCall, setSelectedCall] = useState<Call | null>(null)
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([])
  const [loadingTranscript, setLoadingTranscript] = useState(false)

  useEffect(() => {
    Promise.all([getCustomer(id), getCalls(0, 20, id)]).then(([c, calls]) => {
      setCustomer(c); setCalls(calls); setLoading(false)
    })
  }, [id])

  const openTranscript = async (call: Call) => {
    setSelectedCall(call)
    setLoadingTranscript(true)
    try {
      const t = await getTranscript(call.id)
      setTranscript(t)
    } finally {
      setLoadingTranscript(false)
    }
  }

  const handleCall = async () => {
    if (!customer) return
    setCalling(true)
    try {
      await triggerCall(customer.id)
      logAudit('call.triggered', { target: customer.id, targetLabel: customer.name, meta: { phone: customer.phone, language: customer.language_preference } })
      showToast('Call initiated', 'success', `Calling ${customer.name}…`)
    } catch (e) {
      showError(e)
    } finally {
      setCalling(false)
    }
  }

  const toggleDnc = async () => {
    if (!customer) return
    const next = !customer.is_dnc
    try {
      const updated = await updateCustomer(customer.id, { is_dnc: next })
      setCustomer(updated)
      logAudit(next ? 'customer.dnc_added' : 'customer.dnc_removed', { target: customer.id, targetLabel: customer.name })
      showToast(next ? 'Added to DNC list' : 'Removed from DNC', 'success')
    } catch (e) {
      showError(e)
    }
  }

  if (loading) return (
    <div className="flex justify-center py-16">
      <div className="w-7 h-7 border-2 border-primary-base border-t-transparent rounded-full animate-spin" />
    </div>
  )
  if (!customer) return <div className="text-center py-16 text-text-soft-400 text-sm">Customer not found</div>

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <Link href="/customers" className="inline-flex items-center gap-1.5 text-[12px] text-text-sub-600 hover:text-text-strong-950">
        <ArrowLeft size={12} /> Back to customers
      </Link>

      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <span className="eyebrow">Borrower</span>
          <h1 className="page-title mt-1.5">{customer.name}</h1>
          <p className="text-[12.5px] text-text-soft-400 font-mono mt-2">
            {customer.loan_account_number} · {customer.phone}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Profile card */}
        <div className="card p-5 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-md bg-primary-lighter flex items-center justify-center font-display text-[18px] text-primary-darker">
              {customer.name.split(' ').map(n => n[0]).join('').slice(0,2)}
            </div>
            <div className="min-w-0">
              <p className="text-[14px] font-medium text-text-strong-950 truncate">{customer.name}</p>
              <p className="text-[11px] text-text-soft-400 font-mono mt-0.5 truncate">{customer.phone}</p>
            </div>
          </div>

          <div className="space-y-2.5 pt-4 border-t border-stroke-soft-200 text-[12.5px]">
            {[
              ['Loan account',    customer.loan_account_number],
              ['Outstanding',     formatCurrency(customer.outstanding_amount)],
              ['EMI amount',      formatCurrency(customer.emi_amount)],
              ['Days past due',   `${customer.days_past_due} days`],
              ['Language',        customer.language_preference],
              ['Total calls',     customer.total_calls_made],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between">
                <span className="text-text-soft-400">{k}</span>
                <span className="font-medium text-text-strong-950 tabular">{v}</span>
              </div>
            ))}
            <div className="flex justify-between items-center pt-1">
              <span className="text-text-soft-400">Risk level</span>
              <span className={cn('inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] uppercase tracking-wider font-medium', RISK_BAND[customer.risk_level])}>
                {customer.risk_level}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-4 border-t border-stroke-soft-200">
            {customer.is_dnc && (
              <span className="badge badge-danger gap-1">
                <AlertTriangle size={11} /> DNC listed
              </span>
            )}
            {customer.consent_given ? (
              <span className="badge badge-success gap-1">
                <CheckCircle2 size={11} /> Consent on file
              </span>
            ) : (
              <span className="badge gap-1">
                <X size={11} /> No consent
              </span>
            )}
          </div>

          <button
            onClick={handleCall}
            disabled={calling || customer.is_dnc}
            className="btn-primary w-full"
          >
            {calling
              ? <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              : <Phone size={13} />}
            {calling ? 'Calling…' : 'Trigger AI call'}
          </button>

          <div className="grid grid-cols-2 gap-2">
            <Link href={`/payments/links?customer=${customer.id}`} className="btn-secondary !text-[12px]">
              <IndianRupee size={12} /> Payment link
            </Link>
            <button
              onClick={toggleDnc}
              className={cn('btn-secondary !text-[12px]', customer.is_dnc && 'text-success-darker')}
            >
              <ShieldOff size={12} /> {customer.is_dnc ? 'Remove DNC' : 'Set DNC'}
            </button>
          </div>
        </div>

        {/* Call history */}
        <div className="lg:col-span-2 card overflow-hidden">
          <div className="px-5 py-4 border-b border-stroke-soft-200 flex items-center justify-between">
            <div>
              <p className="section-title">Call history</p>
              <p className="section-subtitle">{calls.length} total calls</p>
            </div>
          </div>
          {calls.length === 0 ? (
            <div className="text-center py-12 text-text-soft-400 text-[12.5px]">No calls made yet</div>
          ) : (
            <div className="divide-y divide-stroke-soft-200">
              {calls.map(c => (
                <button
                  key={c.id}
                  onClick={() => openTranscript(c)}
                  className="w-full flex items-center gap-3 px-5 py-3 text-left hover:bg-bg-weak-50 transition-colors"
                >
                  <div className={cn('w-1.5 h-1.5 rounded-full shrink-0', OUTCOME_DOT[c.outcome || ''] || 'bg-bg-sub-300')} />
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-medium text-text-strong-950">{outcomeLabel(c.outcome)}</p>
                    <p className="text-[11px] text-text-soft-400 mt-0.5 tabular">
                      {formatDate(c.initiated_at)} · {c.duration_seconds}s · {c.language_used}
                    </p>
                  </div>
                  {c.sentiment_label && (
                    <span className="text-[11px] text-text-sub-600 capitalize">{c.sentiment_label}</span>
                  )}
                  <ChevronRight size={13} className="text-text-disabled-300" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Transcript modal */}
      {selectedCall && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setSelectedCall(null)}>
          <div className="bg-bg-white-0 rounded-xl shadow-medium border border-stroke-soft-200 w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-stroke-soft-200 flex items-center justify-between">
              <div>
                <p className="text-[13px] font-medium text-text-strong-950">Call transcript</p>
                <p className="text-[11px] text-text-soft-400 mt-0.5 tabular">
                  {formatDate(selectedCall.initiated_at)} · {selectedCall.language_used}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="badge text-[10.5px] uppercase tracking-wider">{outcomeLabel(selectedCall.outcome)}</span>
                <button onClick={() => setSelectedCall(null)} className="p-1.5 rounded-md hover:bg-bg-weak-50 text-text-soft-400">
                  <X size={14} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {loadingTranscript ? (
                <div className="flex justify-center py-10">
                  <div className="w-6 h-6 border-2 border-primary-base border-t-transparent rounded-full animate-spin" />
                </div>
              ) : transcript.length === 0 ? (
                <div className="text-center py-10 text-text-soft-400 text-[13px]">No transcript available</div>
              ) : transcript.map((t, i) => {
                const isAgent = t.speaker === 'agent'
                return (
                  <div key={i} className={cn('flex gap-2.5 animate-slide-up', !isAgent && 'flex-row-reverse')}>
                    <div className={cn(
                      'w-7 h-7 rounded-md flex items-center justify-center shrink-0',
                      isAgent ? 'bg-primary-lighter text-primary-darker' : 'bg-bg-weak-50 text-text-sub-600'
                    )}>
                      {isAgent ? <Bot size={12} strokeWidth={1.75} /> : <Mic size={12} strokeWidth={1.75} />}
                    </div>
                    <div className={cn(
                      'max-w-[75%] rounded-lg px-3.5 py-2.5',
                      isAgent ? 'bg-primary-base text-white' : 'bg-bg-weak-50 text-text-strong-950'
                    )}>
                      <p className="text-[13px] leading-snug">{t.text}</p>
                      {t.intent && t.intent !== 'unclear' && (
                        <p className={cn('text-[10px] uppercase tracking-wider mt-1.5 font-medium', isAgent ? 'text-white/70' : 'text-text-soft-400')}>
                          Intent · {t.intent.replace(/_/g, ' ')}
                        </p>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="px-5 py-3 border-t border-stroke-soft-200 bg-bg-weak-50 flex items-center gap-4 text-[11px] text-text-sub-600 flex-wrap tabular">
              <span>Duration: <span className="font-medium text-text-strong-950">{selectedCall.duration_seconds}s</span></span>
              <span>Language: <span className="font-medium text-text-strong-950">{selectedCall.language_used}</span></span>
              {selectedCall.promise_amount && (
                <span>Promise: <span className="font-medium text-text-strong-950">₹{selectedCall.promise_amount.toLocaleString('en-IN')}</span></span>
              )}
              {selectedCall.escalated_to_human && (
                <span className="inline-flex items-center gap-1 text-warning-darker font-medium">
                  <AlertTriangle size={10} /> Escalated
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
