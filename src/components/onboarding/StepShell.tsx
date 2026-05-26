'use client'
import { ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Bot, Check } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Props {
  title: string
  subtitle?: string
  step: number
  totalSteps: number
  onNext: () => void
  onBack?: () => void
  nextLabel?: string
  nextDisabled?: boolean
  children: ReactNode
  stepLabels?: string[]
}

export default function StepShell({
  title, subtitle, step, totalSteps, onNext, onBack,
  nextLabel = 'Continue', nextDisabled, children, stepLabels,
}: Props) {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)]">
      {/* Header */}
      <header className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-gray-950 flex items-center gap-3">
        <div className="w-8 h-8 rounded-xl bg-brand-500 flex items-center justify-center">
          <Bot size={16} className="text-white" />
        </div>
        <p className="font-display font-bold text-sm text-slate-900 dark:text-white">LoanRecovery — Setup</p>
      </header>

      <div className="flex-1 flex items-start justify-center px-6 py-10">
        <div className="w-full max-w-2xl">
          {/* Progress */}
          <div className="flex items-center gap-2 mb-10">
            {Array.from({ length: totalSteps }).map((_, i) => {
              const done = i < step - 1
              const active = i === step - 1
              return (
                <div key={i} className="flex-1 flex items-center gap-2">
                  <div className={cn(
                    'w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all',
                    done ? 'bg-emerald-500 text-white' :
                    active ? 'bg-brand-500 text-white ring-4 ring-brand-100 dark:ring-brand-950' :
                    'bg-slate-200 dark:bg-slate-800 text-slate-400'
                  )}>
                    {done ? <Check size={13} /> : i + 1}
                  </div>
                  {i < totalSteps - 1 && (
                    <div className={cn(
                      'flex-1 h-0.5 rounded-full',
                      done ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-800'
                    )} />
                  )}
                </div>
              )
            })}
          </div>

          {stepLabels && (
            <p className="text-xs uppercase tracking-widest font-semibold text-brand-500 mb-2">
              Step {step} of {totalSteps} · {stepLabels[step - 1]}
            </p>
          )}
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}

          <div className="mt-8">{children}</div>

          <div className="mt-10 flex items-center justify-between">
            <button
              type="button"
              onClick={onBack}
              disabled={!onBack || step === 1}
              className="btn-secondary disabled:opacity-30 disabled:pointer-events-none"
            >
              <ArrowLeft size={15} /> Back
            </button>
            <button type="button" onClick={onNext} disabled={nextDisabled} className="btn-primary disabled:opacity-50">
              {nextLabel}
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
