'use client'
import { ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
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
    <div className="min-h-screen flex flex-col bg-bg-weak-50">
      {/* Header */}
      <header className="px-6 h-14 border-b border-stroke-soft-200 bg-bg-white-0 flex items-center gap-2.5">
        <div className="w-7 h-7 rounded-lg bg-primary-base flex items-center justify-center shadow-button">
          <span className="text-white text-[11px] font-bold tracking-tight">LR</span>
        </div>
        <p className="text-[14px] font-medium text-text-strong-950 tracking-tight">LoanRecovery</p>
        <span className="text-text-soft-400 mx-1">·</span>
        <p className="text-[13px] text-text-sub-600">Setup</p>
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
                    'w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-medium transition-all tabular',
                    done ? 'bg-primary-base text-white' :
                    active ? 'bg-text-strong-950 text-bg-white-0 ring-4 ring-bg-weak-50' :
                    'bg-bg-soft-200 text-text-soft-400'
                  )}>
                    {done ? <Check size={11} strokeWidth={2.5} /> : i + 1}
                  </div>
                  {i < totalSteps - 1 && (
                    <div className={cn(
                      'flex-1 h-px',
                      done ? 'bg-primary-base' : 'bg-stroke-soft-200'
                    )} />
                  )}
                </div>
              )
            })}
          </div>

          {stepLabels && (
            <p className="eyebrow mb-2">
              Step <span className="tabular">{step}</span> of <span className="tabular">{totalSteps}</span> · {stepLabels[step - 1]}
            </p>
          )}
          <h1 className="display-h1">{title}</h1>
          {subtitle && <p className="mt-3 text-[14px] text-text-sub-600 leading-relaxed">{subtitle}</p>}

          <div className="mt-8">{children}</div>

          <div className="mt-10 flex items-center justify-between">
            <button
              type="button"
              onClick={onBack}
              disabled={!onBack || step === 1}
              className="btn-secondary disabled:opacity-30 disabled:pointer-events-none"
            >
              <ArrowLeft size={13} /> Back
            </button>
            <button type="button" onClick={onNext} disabled={nextDisabled} className="btn-primary disabled:opacity-50">
              {nextLabel}
              <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
