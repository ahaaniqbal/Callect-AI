'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Bot, ArrowRight, CheckCircle2 } from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { useToast } from '@/lib/toast'

export default function SignupPage() {
  const { session, signup } = useAuth()
  const { showError, showToast } = useToast()
  const router = useRouter()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [orgName, setOrgName] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (session) router.replace('/')
  }, [session, router])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await signup({ name, email, orgName })
      showToast('Account created!', 'success', `Let's set up ${orgName}…`)
      router.replace('/onboarding')
    } catch (err) {
      showError(err)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen flex bg-[var(--bg)]">
      <div className="w-full lg:w-1/2 flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-sm">
          <div className="flex items-center gap-2.5 mb-10">
            <div className="w-9 h-9 rounded-xl bg-brand-500 flex items-center justify-center shadow-sm">
              <Bot size={18} className="text-white" />
            </div>
            <div>
              <p className="font-display font-bold text-base text-slate-900 dark:text-white leading-none">LoanRecovery</p>
              <p className="text-[10px] text-slate-400 font-mono mt-0.5">AI Recovery Platform</p>
            </div>
          </div>

          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white mb-2">Start recovering</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-8">Create your organization. We&apos;ll set everything up in 5 quick steps.</p>

          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide mb-2 block">Your name</label>
              <input
                required
                className="input"
                placeholder="Faiz Aslam"
                value={name}
                onChange={e => setName(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide mb-2 block">Work email</label>
              <input
                required
                type="email"
                className="input"
                placeholder="you@bank.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide mb-2 block">Bank / NBFC name</label>
              <input
                required
                className="input"
                placeholder="Acme Finance Ltd"
                value={orgName}
                onChange={e => setOrgName(e.target.value)}
              />
            </div>

            <button type="submit" disabled={submitting || !name || !email || !orgName} className="btn-primary w-full justify-center disabled:opacity-50">
              {submitting ? 'Creating…' : 'Create account'}
              <ArrowRight size={15} />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
            Already have an account?{' '}
            <Link href="/login" className="text-brand-500 hover:text-brand-600 font-medium">Sign in</Link>
          </p>
        </div>
      </div>

      <div className="hidden lg:flex w-1/2 bg-gradient-to-br from-slate-900 via-brand-900 to-slate-950 text-white p-12 flex-col justify-center relative overflow-hidden">
        <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_20%_50%,rgba(54,170,246,0.4),transparent_50%),radial-gradient(circle_at_80%_30%,rgba(12,143,231,0.3),transparent_50%)]" />
        <div className="relative max-w-md">
          <p className="text-xs uppercase tracking-widest font-semibold text-brand-300">Why teams switch</p>
          <h2 className="font-display text-3xl font-bold mt-3 leading-tight">From manual calls to AI-led recovery in under a day.</h2>

          <ul className="mt-8 space-y-4">
            {[
              { title: '3x more contact attempts', desc: 'AI calls every borrower in their preferred language at the right time.' },
              { title: '40% higher promise-to-pay rate', desc: 'Sentiment-aware scripts adapt mid-call, securing more commitments.' },
              { title: 'Zero RBI violations', desc: 'Built-in DNC, calling-hour, and call-cap enforcement on every outbound.' },
              { title: 'Full audit trail', desc: 'Every action timestamped, every transcript stored, every escalation logged.' },
            ].map(item => (
              <li key={item.title} className="flex gap-3">
                <CheckCircle2 size={18} className="text-brand-300 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-sm">{item.title}</p>
                  <p className="text-xs opacity-70 mt-0.5">{item.desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
