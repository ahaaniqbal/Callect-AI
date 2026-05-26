'use client'
import { GripVertical, IndianRupee, Calendar, MessageCircle } from 'lucide-react'
import Link from 'next/link'
import { formatCurrency, formatDate, cn } from '@/lib/utils'
import type { PaymentPromise, PromiseStage } from '@/lib/mocks/payments'

const STAGE_ACCENT: Record<PromiseStage, string> = {
  pending:   'border-l-amber-400',
  confirmed: 'border-l-brand-400',
  broken:    'border-l-rose-400',
  honored:   'border-l-emerald-400',
}

export default function KanbanCard({ promise, onDragStart }: { promise: PaymentPromise; onDragStart: (id: string) => void }) {
  const dueIn = Math.round((new Date(promise.promisedDate).getTime() - Date.now()) / (1000 * 3600 * 24))
  const overdue = dueIn < 0 && promise.stage !== 'honored'

  return (
    <div
      draggable
      onDragStart={() => onDragStart(promise.id)}
      className={cn(
        'card p-3 cursor-grab active:cursor-grabbing border-l-4 hover:shadow-card-hover',
        STAGE_ACCENT[promise.stage]
      )}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <Link href={`/customers/${promise.customerId}`} className="font-semibold text-sm text-slate-900 dark:text-white hover:text-brand-500 truncate">
          {promise.customerName}
        </Link>
        <GripVertical size={14} className="text-slate-300 shrink-0 mt-0.5" />
      </div>
      <div className="flex items-center gap-2 text-xs">
        <IndianRupee size={11} className="text-emerald-500" />
        <span className="font-semibold text-slate-700 dark:text-slate-300">{formatCurrency(promise.amount)}</span>
      </div>
      <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-1">
        <Calendar size={10} />
        <span>{formatDate(promise.promisedDate)}</span>
        {dueIn !== 0 && promise.stage === 'pending' && (
          <span className={cn('font-semibold', overdue ? 'text-rose-500' : 'text-amber-500')}>
            {overdue ? `${Math.abs(dueIn)}d overdue` : `${dueIn}d`}
          </span>
        )}
      </div>
      {promise.notes && (
        <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-start gap-1.5 text-[11px] text-slate-500">
          <MessageCircle size={10} className="mt-0.5 shrink-0" />
          <span className="line-clamp-2">{promise.notes}</span>
        </div>
      )}
    </div>
  )
}
