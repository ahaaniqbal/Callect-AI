'use client'
import { GripVertical, Calendar, MessageCircle } from 'lucide-react'
import Link from 'next/link'
import { formatCurrency, formatDate, cn } from '@/lib/utils'
import type { PaymentPromise, PromiseStage } from '@/lib/mocks/payments'

const STAGE_ACCENT: Record<PromiseStage, string> = {
  pending:   'border-l-warning-base',
  confirmed: 'border-l-text-soft-400',
  broken:    'border-l-error-base',
  honored:   'border-l-primary-base',
}

export default function KanbanCard({ promise, onDragStart }: { promise: PaymentPromise; onDragStart: (id: string) => void }) {
  const dueIn = Math.round((new Date(promise.promisedDate).getTime() - Date.now()) / (1000 * 3600 * 24))
  const overdue = dueIn < 0 && promise.stage !== 'honored'

  return (
    <div
      draggable
      onDragStart={() => onDragStart(promise.id)}
      className={cn(
        'bg-bg-white-0 rounded-md p-3 cursor-grab active:cursor-grabbing border border-stroke-soft-200 border-l-2 hover:shadow-button transition-shadow',
        STAGE_ACCENT[promise.stage]
      )}
    >
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <Link href={`/customers/${promise.customerId}`} className="text-[13px] font-medium text-text-strong-950 hover:underline truncate">
          {promise.customerName}
        </Link>
        <GripVertical size={13} className="text-text-disabled-300 shrink-0 mt-0.5" />
      </div>
      <p className="font-display text-[18px] leading-none text-text-strong-950 tabular">{formatCurrency(promise.amount)}</p>
      <div className="flex items-center gap-1.5 text-[11px] text-text-soft-400 mt-2 tabular">
        <Calendar size={10} strokeWidth={1.75} />
        <span>{formatDate(promise.promisedDate)}</span>
        {dueIn !== 0 && promise.stage === 'pending' && (
          <span className={cn('font-medium ml-auto', overdue ? 'text-error-darker' : 'text-warning-darker')}>
            {overdue ? `${Math.abs(dueIn)}d overdue` : `${dueIn}d`}
          </span>
        )}
      </div>
      {promise.notes && (
        <div className="mt-3 pt-2.5 border-t border-stroke-soft-200 flex items-start gap-1.5 text-[11px] text-text-sub-600">
          <MessageCircle size={10} className="mt-0.5 shrink-0" strokeWidth={1.75} />
          <span className="line-clamp-2 leading-relaxed">{promise.notes}</span>
        </div>
      )}
    </div>
  )
}
