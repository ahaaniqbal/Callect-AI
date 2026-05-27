'use client'
import { Bell, Check, Trash2, Phone, IndianRupee, ShieldCheck, Megaphone, AlertCircle, Filter } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { useNotifications, type NotificationKind } from '@/lib/notifications'
import EmptyState from '@/components/common/EmptyState'
import { cn } from '@/lib/utils'

const KIND_ICON: Record<NotificationKind, typeof Bell> = {
  call: Phone,
  payment: IndianRupee,
  compliance: ShieldCheck,
  campaign: Megaphone,
  system: AlertCircle,
}

const KIND_COLOR: Record<NotificationKind, string> = {
  call:       'bg-success-lighter text-success-darker',
  payment:    'bg-warning-lighter text-warning-darker',
  compliance: 'bg-error-lighter   text-error-darker',
  campaign:   'bg-primary-lighter text-primary-darker',
  system:     'bg-bg-weak-50      text-text-sub-600',
}

function timeAgo(dateStr: string): string {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000)
  if (diff < 60) return `${diff}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

export default function NotificationsPage() {
  const { items, unreadCount, markRead, markAllRead, clear } = useNotifications()
  const [filter, setFilter] = useState<'all' | NotificationKind>('all')

  const visible = items.filter(i => filter === 'all' || i.kind === filter)

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <span className="eyebrow">Activity</span>
          <h1 className="page-title mt-1.5 flex items-center gap-3">
            Notifications
            {unreadCount > 0 && (
              <span className="badge badge-accent text-[11px]">{unreadCount} unread</span>
            )}
          </h1>
          <p className="text-[13px] text-text-sub-600 mt-2 max-w-lg">All updates across calls, payments, compliance, and campaigns.</p>
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button onClick={markAllRead} className="btn-secondary text-sm">
              <Check size={13} /> Mark all read
            </button>
          )}
          {items.length > 0 && (
            <button onClick={clear} className="btn-danger text-sm">
              <Trash2 size={13} /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Filter chips */}
      <div className="card p-2 flex items-center gap-1 overflow-x-auto">
        {(['all', 'call', 'payment', 'compliance', 'campaign', 'system'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors capitalize',
              filter === f
                ? 'bg-primary-lighter text-primary-darker'
                : 'text-text-sub-600 hover:bg-bg-weak-50 hover:text-text-strong-950'
            )}
          >
            {f}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Bell}
            title={items.length === 0 ? 'No notifications yet' : `No ${filter} notifications`}
            description="Actions across your dashboard will surface here in real time."
          />
        </div>
      ) : (
        <div className="card overflow-hidden">
          {visible.map(n => {
            const Icon = KIND_ICON[n.kind]
            return (
              <Link
                key={n.id}
                href={n.link || '#'}
                onClick={() => markRead(n.id)}
                className={cn(
                  'flex items-start gap-3 px-5 py-3.5 border-b last:border-0 border-stroke-soft-200 hover:bg-bg-weak-50 transition-colors',
                  !n.read && 'bg-primary-lighter/40'
                )}
              >
                <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center shrink-0', KIND_COLOR[n.kind])}>
                  <Icon size={14} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{n.title}</p>
                    {!n.read && <span className="w-1.5 h-1.5 rounded-full bg-primary-base" />}
                  </div>
                  {n.body && <p className="text-[12px] text-text-sub-600 mt-1 leading-relaxed">{n.body}</p>}
                  <p className="text-[10.5px] text-text-soft-400 mt-1.5 tabular">{timeAgo(n.createdAt)} · <span className="capitalize">{n.kind}</span></p>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
