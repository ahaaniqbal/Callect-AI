'use client'
import Link from 'next/link'
import { IndianRupee, MessageCircle, Kanban, Wallet, ArrowUpRight } from 'lucide-react'

const TABS = [
  { href: '/payments/links',          label: 'Payment links',  icon: IndianRupee, desc: 'Generate Razorpay links and copy URLs' },
  { href: '/payments/whatsapp',       label: 'WhatsApp',       icon: MessageCircle, desc: 'Template builder and send via wa.me' },
  { href: '/payments/promises',       label: 'Promises',       icon: Kanban, desc: 'Kanban tracker of promise-to-pay' },
  { href: '/payments/reconciliation', label: 'Reconciliation', icon: Wallet, desc: 'Auto-match bank receipts to promises' },
]

export default function PaymentsHubPage() {
  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div>
        <span className="eyebrow">Payments</span>
        <h1 className="page-title mt-2">
          The full recovery loop.
        </h1>
        <p className="text-sm text-muted-foreground mt-3 max-w-lg leading-relaxed">
          Get a promise → send a link → confirm payment → reconcile to your bank account. End to end in under five minutes.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {TABS.map(t => (
          <Link
            key={t.href}
            href={t.href}
            className="card p-5 hover:bg-accent/30 transition-colors group flex items-start gap-4"
          >
            <div className="w-9 h-9 rounded-md bg-secondary text-secondary-foreground flex items-center justify-center shrink-0">
              <t.icon size={16} strokeWidth={1.75} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <p className="font-medium text-sm text-foreground">{t.label}</p>
                <ArrowUpRight size={14} className="text-muted-foreground group-hover:text-foreground transition-colors" />
              </div>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{t.desc}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
