'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Bot, ArrowRight, ShieldCheck, Sparkles, Languages, IndianRupee } from 'lucide-react'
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
      showToast('Welcome back!', 'success', 'Loading your dashboard…')
      router.replace('/')
    } catch (err) {
      showError(err)
    } finally {
      setSubmitting(false)
    }
  }

  const quickLogin = (email: string) => {
    setEmail(email)
    setPassword('demo')
  }

  return (
    <div className="min-h-screen flex bg-[var(--bg)]">
      {/* Left: form */}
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

          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white mb-2">Welcome back</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-8">Sign in to your bank&apos;s recovery dashboard.</p>

          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide mb-2 block">Email</label>
              <input
                type="email"
                required
                className="input"
                placeholder="you@bank.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide mb-2 block">Password</label>
              <input
                type="password"
                required
                className="input"
                placeholder="••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full justify-center disabled:opacity-50">
              {submitting ? 'Signing in…' : 'Sign in'}
              <ArrowRight size={15} />
            </button>
          </form>

          <div className="mt-6 p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <p className="text-[11px] uppercase tracking-wide font-semibold text-slate-400 mb-2">Demo accounts (password: demo)</p>
            <div className="space-y-1">
              {DEMO_USERS.map(u => (
                <button
                  key={u.email}
                  type="button"
                  onClick={() => quickLogin(u.email)}
                  className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-800 text-xs transition-colors flex justify-between items-center"
                >
                  <span className="text-slate-700 dark:text-slate-300 font-mono">{u.email}</span>
                  <span className="text-[10px] text-brand-500 font-semibold uppercase">{u.role}</span>
                </button>
              ))}
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
            New to LoanRecovery?{' '}
            <Link href="/signup" className="text-brand-500 hover:text-brand-600 font-medium">Create an account</Link>
          </p>
        </div>
      </div>

      {/* Right: marketing */}
      <div className="hidden lg:flex w-1/2 bg-gradient-to-br from-brand-500 via-brand-600 to-brand-800 text-white p-12 flex-col justify-between relative overflow-hidden">
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.4),transparent_50%),radial-gradient(circle_at_70%_80%,rgba(255,255,255,0.3),transparent_50%)]" />

        <div className="relative">
          <p className="text-xs uppercase tracking-widest font-semibold opacity-70">AI-powered loan recovery</p>
          <h2 className="font-display text-4xl font-bold mt-3 leading-tight">
            Recover more.<br />
            Comply by default.<br />
            <span className="text-brand-200">Calls in 9 languages.</span>
          </h2>
          <p className="mt-4 text-sm opacity-80 max-w-md">
            Trusted by collections teams at NBFCs and retail banks across India to automate outbound recovery while staying RBI-compliant.
          </p>
        </div>

        <div className="relative grid grid-cols-2 gap-4">
          {[
            { icon: Languages, label: '9 Indian languages', sub: 'Hindi, Tamil, Telugu, Bengali, Marathi & more' },
            { icon: ShieldCheck, label: 'RBI compliant', sub: 'DNC checks, calling hours, audit trail' },
            { icon: IndianRupee, label: 'Payment automation', sub: 'Razorpay links, WhatsApp follow-ups' },
            { icon: Sparkles, label: 'Ops intelligence', sub: 'Campaigns, A/B testing, cohort analytics' },
          ].map(({ icon: Icon, label, sub }) => (
            <div key={label} className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/20">
              <Icon size={20} className="opacity-90" />
              <p className="font-semibold text-sm mt-2">{label}</p>
              <p className="text-[11px] opacity-70 mt-0.5 leading-snug">{sub}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
