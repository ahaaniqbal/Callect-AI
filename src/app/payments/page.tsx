'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { IndianRupee, MessageCircle, Kanban, Wallet, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

const TABS = [
  { href: '/payments/links', label: 'Payment Links', icon: IndianRupee, desc: 'Generate Razorpay links & copy URLs' },
  { href: '/payments/whatsapp', label: 'WhatsApp', icon: MessageCircle, desc: 'Template builder + send via wa.me' },
  { href: '/payments/promises', label: 'Promises', icon: Kanban, desc: 'Kanban tracker of promise-to-pay' },
  { href: '/payments/reconciliation', label: 'Reconciliation', icon: Wallet, desc: 'Auto-match bank receipts to promises' },
]

export default function PaymentsHubPage() {
  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="page-title flex items-center gap-2">
          <IndianRupee size={24} className="text-emerald-500" />
          Payment recovery
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          The full lifecycle: get a promise → send a link → confirm payment → reconcile to your bank account.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {TABS.map(t => (
          <Link
            key={t.href}
            href={t.href}
            className="card p-6 hover:border-brand-200 dark:hover:border-brand-800 transition-all group"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-center">
                <t.icon size={20} className="text-emerald-500" />
              </div>
              <ChevronRight size={16} className="text-slate-400 group-hover:text-brand-500 transition-colors" />
            </div>
            <p className="font-display font-bold text-base text-slate-900 dark:text-white">{t.label}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{t.desc}</p>
          </Link>
        ))}
      </div>

      <div className="card p-6 bg-gradient-to-br from-emerald-50 to-brand-50 dark:from-emerald-950/40 dark:to-brand-950/40 border-emerald-200 dark:border-emerald-900">
        <p className="text-xs uppercase tracking-widest font-semibold text-emerald-700 dark:text-emerald-300">Pro tip</p>
        <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mt-2">
          The flow that converts: AI agent secures the promise on a call → instantly generate a Razorpay link → send via WhatsApp template → track on the promises kanban → auto-reconcile when the bank receipt comes in. End to end in under 5 minutes.
        </p>
      </div>
    </div>
  )
}
