'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { useAuth, DEMO_USERS } from '@/lib/auth'
import { useToast } from '@/lib/toast'

export default function LoginPage() {
  const { session, login } = useAuth()
  const { showError, showToast } = useToast()
  const router = useRouter()
  const [email, setEmail] = useState('admin@demo.bank')
  const [password, setPassword] = useState('demo')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (session) router.replace('/')
  }, [session, router])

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
    <div className="min-h-screen flex bg-background">
      {/* Form pane */}
      <div className="w-full lg:w-[42%] flex items-center justify-center px-6 py-10 relative">
        <Link href="/" className="absolute top-6 left-6 flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-foreground flex items-center justify-center">
            <span className="text-background text-[10px] font-bold">LR</span>
          </div>
          <span className="text-sm font-medium text-foreground tracking-tight">LoanRecovery</span>
        </Link>

        <div className="w-full max-w-[360px]">
          <h1 className="font-display text-[44px] leading-[1.05] tracking-tight text-foreground">
            Sign in
          </h1>
          <p className="text-sm text-muted-foreground mt-2">
            Enter your credentials to access your dashboard.
          </p>

          <form onSubmit={submit} className="space-y-4 mt-8">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Email</label>
              <input
                type="email"
                required
                className="input"
                placeholder="you@bank.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-xs font-medium text-foreground">Password</label>
                <button type="button" className="text-xs text-muted-foreground hover:text-foreground">Forgot?</button>
              </div>
              <input
                type="password"
                required
                className="input"
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full h-10">
              {submitting ? 'Signing in…' : <>Sign in <ArrowRight size={14} /></>}
            </button>
          </form>

          {/* Demo accounts */}
          <div className="mt-8 pt-6 border-t border-border">
            <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground mb-3">Demo accounts · password: demo</p>
            <div className="space-y-px">
              {DEMO_USERS.map(u => (
                <button
                  key={u.email}
                  type="button"
                  onClick={() => { setEmail(u.email); setPassword('demo') }}
                  className="w-full flex items-center justify-between px-2 py-1.5 rounded-md hover:bg-accent text-left transition-colors"
                >
                  <span className="text-xs font-mono text-foreground">{u.email}</span>
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{u.role}</span>
                </button>
              ))}
            </div>
          </div>

          <p className="mt-8 text-xs text-muted-foreground">
            New to LoanRecovery?{' '}
            <Link href="/signup" className="font-medium text-foreground hover:underline">Create an account →</Link>
          </p>
        </div>
      </div>

      {/* Editorial pane */}
      <div className="hidden lg:flex w-[58%] border-l border-border bg-background relative flex-col justify-between p-12">
        <div className="flex items-center gap-2">
          <span className="eyebrow">Loan Recovery</span>
          <span className="w-1 h-1 rounded-full bg-muted-foreground/40" />
          <span className="eyebrow">Built for Indian NBFCs</span>
        </div>

        <div className="max-w-xl">
          <h2 className="font-display text-[80px] leading-[0.95] tracking-tightest text-foreground">
            Recover<br/>
            <em className="not-italic text-muted-foreground">with</em><br/>
            empathy.
          </h2>
          <p className="text-base text-muted-foreground mt-8 max-w-md leading-relaxed">
            AI voice agents that speak nine Indian languages, RBI compliance baked into every call, and a complete payment recovery loop — from promise to reconciliation.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-8 max-w-2xl">
          {[
            ['9 Indian languages', 'Hindi, Tamil, Telugu, Bengali, Marathi & more'],
            ['RBI compliant', 'DNC, hours, audit, prohibited phrases'],
            ['Payment recovery', 'Links, WhatsApp, kanban, reconciliation'],
          ].map(([title, sub]) => (
            <div key={title}>
              <p className="text-xs font-medium text-foreground">{title}</p>
              <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">{sub}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
