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
  call: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600',
  payment: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600',
  compliance: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600',
  campaign: 'bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600',
  system: 'bg-slate-100 dark:bg-slate-800 text-slate-600',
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
          <h1 className="page-title flex items-center gap-2">
            <Bell size={24} className="text-brand-500" />
            Notifications
            {unreadCount > 0 && (
              <span className="badge bg-rose-50 dark:bg-rose-950/40 text-rose-600">{unreadCount} unread</span>
            )}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">All updates across calls, payments, compliance, and campaigns.</p>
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
                ? 'bg-brand-500 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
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
                  'flex items-start gap-3 px-5 py-4 border-b last:border-0 border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors',
                  !n.read && 'bg-brand-50/40 dark:bg-brand-950/20'
                )}
              >
                <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center shrink-0', KIND_COLOR[n.kind])}>
                  <Icon size={14} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{n.title}</p>
                    {!n.read && <span className="w-2 h-2 rounded-full bg-brand-500" />}
                  </div>
                  {n.body && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{n.body}</p>}
                  <p className="text-[10px] text-slate-400 mt-1">{timeAgo(n.createdAt)} · <span className="capitalize">{n.kind}</span></p>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
