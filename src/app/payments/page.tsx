'use client'
import Link from 'next/link'
import { IndianRupee, MessageCircle, Kanban, Wallet, ArrowUpRight } from 'lucide-react'

const TABS = [
  { href: '/payments/links',          label: 'Payment links',  icon: IndianRupee,    desc: 'Generate Razorpay links and copy URLs' },
  { href: '/payments/whatsapp',       label: 'WhatsApp',       icon: MessageCircle,  desc: 'Template builder and send via wa.me' },
  { href: '/payments/promises',       label: 'Promises',       icon: Kanban,         desc: 'Kanban tracker of promise-to-pay' },
  { href: '/payments/reconciliation', label: 'Reconciliation', icon: Wallet,         desc: 'Auto-match bank receipts to promises' },
]

export default function PaymentsHubPage() {
  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div>
        <span className="eyebrow !text-primary-darker">Payments</span>
        <h1 className="page-title mt-2">
          The full recovery loop.
        </h1>
        <p className="text-[14px] text-text-sub-600 mt-4 max-w-lg leading-relaxed">
          Get a promise → send a link → confirm payment → reconcile to your bank account. End to end in under five minutes.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {TABS.map(t => (
          <Link
            key={t.href}
            href={t.href}
            className="card p-5 hover:shadow-regular hover:border-primary-light transition-all group flex items-start gap-4"
          >
            <div className="w-10 h-10 rounded-lg bg-primary-lighter text-primary-darker flex items-center justify-center shrink-0">
              <t.icon size={17} strokeWidth={1.75} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <p className="text-[15px] font-medium text-text-strong-950">{t.label}</p>
                <ArrowUpRight size={15} className="text-text-soft-400 group-hover:text-primary-darker transition-colors" />
              </div>
              <p className="text-[13px] text-text-sub-600 mt-1 leading-relaxed">{t.desc}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
