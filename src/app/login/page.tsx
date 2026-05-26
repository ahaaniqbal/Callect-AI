'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowRight, Check } from 'lucide-react'
import { useAuth, DEMO_USERS } from '@/lib/auth'
import { useToast } from '@/lib/toast'

export default function LoginPage() {
  const { session, login } = useAuth()
  const { showError, showToast } = useToast()
  const router = useRouter()
  const [email, setEmail] = useState('admin@demo.bank')
  const [password, setPassword] = useState('demo')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => { if (session) router.replace('/') }, [session, router])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await login(email, password)
      showToast('Welcome back', 'success')
      router.replace('/')
    } catch (err) {
      showError(err)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen flex bg-bg-weak-50">
      {/* Form pane */}
      <div className="w-full lg:w-[44%] flex items-center justify-center px-6 py-10 relative bg-bg-white-0">
        <Link href="/" className="absolute top-6 left-6 flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-primary-base flex items-center justify-center shadow-button">
            <span className="text-white text-[11px] font-bold">LR</span>
          </div>
          <span className="text-[15px] font-medium text-text-strong-950 tracking-tight">LoanRecovery</span>
        </Link>

        <div className="w-full max-w-[360px]">
          <h1 className="hero-title text-[56px]">Sign in</h1>
          <p className="text-[14px] text-text-sub-600 mt-3 leading-relaxed">
            Enter your credentials to access your recovery dashboard.
          </p>

          <form onSubmit={submit} className="space-y-4 mt-8">
            <div className="space-y-1.5">
              <label className="text-[12px] font-medium text-text-strong-950">Email</label>
              <input type="email" required className="input" placeholder="you@bank.com" value={email} onChange={e => setEmail(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-[12px] font-medium text-text-strong-950">Password</label>
                <button type="button" className="text-[11px] text-text-sub-600 hover:text-text-strong-950">Forgot?</button>
              </div>
              <input type="password" required className="input" value={password} onChange={e => setPassword(e.target.value)} />
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full !h-10">
              {submitting ? 'Signing in…' : <>Sign in <ArrowRight size={14} /></>}
            </button>
          </form>

          {/* Demo accounts */}
          <div className="mt-8 pt-6 border-t border-stroke-soft-200">
            <p className="section-label mb-3">Demo accounts · password: demo</p>
            <div className="space-y-0.5">
              {DEMO_USERS.map(u => (
                <button
                  key={u.email}
                  type="button"
                  onClick={() => { setEmail(u.email); setPassword('demo') }}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-bg-weak-50 text-left transition-colors group"
                >
                  <span className="text-[12px] font-mono text-text-strong-950">{u.email}</span>
                  <span className="text-[10px] uppercase tracking-wider text-text-soft-400 group-hover:text-primary-darker">{u.role}</span>
                </button>
              ))}
            </div>
          </div>

          <p className="mt-8 text-[12px] text-text-sub-600">
            New to LoanRecovery?{' '}
            <Link href="/signup" className="font-medium text-primary-darker hover:text-primary-base">Create an account →</Link>
          </p>
        </div>
      </div>

      {/* Editorial pane */}
      <div className="hidden lg:flex w-[56%] relative flex-col justify-between p-14 bg-bg-weak-50 overflow-hidden">
        {/* Subtle green wash */}
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse 60% 50% at 70% 30%, var(--primary-lighter), transparent 65%)' }} />

        <div className="relative flex items-center gap-2.5">
          <span className="eyebrow">Loan Recovery</span>
          <span className="w-1 h-1 rounded-full bg-text-soft-400/60" />
          <span className="eyebrow">For Indian NBFCs</span>
        </div>

        <div className="relative max-w-2xl">
          <h2 className="hero-title text-[88px] leading-[0.95]">
            Recover<br/>
            <em className="not-italic text-text-soft-400">with</em><br/>
            <span className="text-primary-darker">empathy.</span>
          </h2>
          <p className="text-[15px] text-text-sub-600 mt-8 max-w-md leading-relaxed">
            AI voice agents that speak nine Indian languages, RBI compliance baked into every call, and a complete payment recovery loop — from promise to reconciliation.
          </p>
        </div>

        <div className="relative grid grid-cols-3 gap-8 max-w-2xl">
          {[
            ['9 Indian languages', 'Hindi, Tamil, Telugu, Bengali, Marathi & more'],
            ['RBI compliant',      'DNC, hours, audit, prohibited phrases'],
            ['Payment recovery',   'Links, WhatsApp, kanban, reconciliation'],
          ].map(([title, sub]) => (
            <div key={title}>
              <div className="flex items-center gap-1.5">
                <Check size={12} className="text-primary-base shrink-0" />
                <p className="text-[12px] font-medium text-text-strong-950">{title}</p>
              </div>
              <p className="text-[11px] text-text-sub-600 mt-1 leading-relaxed pl-[18px]">{sub}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
