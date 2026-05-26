'use client'
import Link from 'next/link'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Props {
  icon?: LucideIcon
  title: string
  description?: string
  actionLabel?: string
  actionHref?: string
  onAction?: () => void
  className?: string
}

export default function EmptyState({ icon: Icon, title, description, actionLabel, actionHref, onAction, className }: Props) {
  return (
    <div className={cn('flex flex-col items-center justify-center text-center px-6 py-16', className)}>
      {Icon && (
        <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
          <Icon size={22} className="text-slate-400" />
        </div>
      )}
      <p className="text-base font-display font-bold text-slate-900 dark:text-white">{title}</p>
      {description && <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-md">{description}</p>}
      {(actionLabel && (actionHref || onAction)) && (
        actionHref ? (
          <Link href={actionHref} className="btn-primary mt-5 text-sm">{actionLabel}</Link>
        ) : (
          <button onClick={onAction} className="btn-primary mt-5 text-sm">{actionLabel}</button>
        )
      )}
    </div>
  )
}
