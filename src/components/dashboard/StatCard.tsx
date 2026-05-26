import { cn } from '@/lib/utils'
import { LucideIcon } from 'lucide-react'

export default function StatCard({
  label, value, sub, icon: Icon, color: _color, trend
}: {
  label: string
  value: string | number
  sub?: string
  icon: LucideIcon
  color?: 'brand' | 'emerald' | 'amber' | 'rose'
  trend?: { value: number; label: string }
}) {
  return (
    <div className="stat-card">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-text-sub-600">
          <Icon size={14} strokeWidth={1.75} />
          <span className="text-[12px] font-medium">{label}</span>
        </div>
        {trend && (
          <span className={cn(
            'inline-flex items-center gap-0.5 text-[11px] font-medium tabular',
            trend.value >= 0 ? 'text-success-darker' : 'text-error-darker'
          )}>
            {trend.value >= 0 ? '↑' : '↓'} {Math.abs(trend.value)}%
          </span>
        )}
      </div>
      <div className="mt-1">
        <p className="font-display text-[32px] leading-none tracking-tight text-text-strong-950 tabular">{value}</p>
        {sub && <p className="text-[11px] text-text-soft-400 mt-2.5">{sub}</p>}
      </div>
    </div>
  )
}
