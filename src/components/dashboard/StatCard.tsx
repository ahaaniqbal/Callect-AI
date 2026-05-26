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
        <div className="flex items-center gap-2 text-muted-foreground">
          <Icon size={14} strokeWidth={1.75} />
          <span className="text-xs font-medium">{label}</span>
        </div>
        {trend && (
          <span className={cn(
            'inline-flex items-center text-[11px] font-medium tabular-nums',
            trend.value >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'
          )}>
            {trend.value >= 0 ? '↑' : '↓'} {Math.abs(trend.value)}%
          </span>
        )}
      </div>
      <div className="mt-2">
        <p className="font-display text-[28px] leading-none tracking-tight text-foreground tabular-nums">{value}</p>
        {sub && <p className="text-xs text-muted-foreground mt-2">{sub}</p>}
      </div>
    </div>
  )
}
