'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowRight, Check } from 'lucide-react'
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
      showToast('Account created', 'success')
      router.replace('/onboarding')
    } catch (err) {
      showError(err)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen flex bg-background">
      <div className="w-full lg:w-[42%] flex items-center justify-center px-6 py-10 relative">
        <Link href="/" className="absolute top-6 left-6 flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-foreground flex items-center justify-center">
            <span className="text-background text-[10px] font-bold">LR</span>
          </div>
          <span className="text-sm font-medium text-foreground tracking-tight">LoanRecovery</span>
        </Link>

        <div className="w-full max-w-[360px]">
          <h1 className="font-display text-[44px] leading-[1.05] tracking-tight text-foreground">
            Create<br/>your workspace
          </h1>
          <p className="text-sm text-muted-foreground mt-3">
            Five quick steps after this and you&apos;ll be calling borrowers in minutes.
          </p>

          <form onSubmit={submit} className="space-y-4 mt-8">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Your name</label>
              <input required className="input" placeholder="Faiz Aslam" value={name} onChange={e => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Work email</label>
              <input required type="email" className="input" placeholder="you@bank.com" value={email} onChange={e => setEmail(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Bank / NBFC</label>
              <input required className="input" placeholder="Acme Finance Ltd" value={orgName} onChange={e => setOrgName(e.target.value)} />
            </div>

            <button type="submit" disabled={submitting || !name || !email || !orgName} className="btn-primary w-full h-10">
              {submitting ? 'Creating…' : <>Continue <ArrowRight size={14} /></>}
            </button>
          </form>

          <p className="mt-8 text-xs text-muted-foreground">
            Already have an account?{' '}
            <Link href="/login" className="font-medium text-foreground hover:underline">Sign in →</Link>
          </p>
        </div>
      </div>

      <div className="hidden lg:flex w-[58%] border-l border-border bg-background flex-col justify-between p-12 relative">
        <span className="eyebrow">Why teams switch</span>

        <div className="max-w-md">
          <h2 className="font-display text-[56px] leading-[1] tracking-tightest text-foreground">
            From <em className="not-italic text-muted-foreground">manual</em> to AI-led recovery in under a day.
          </h2>

          <ul className="mt-10 space-y-5">
            {[
              ['3× more contact attempts', 'AI calls every borrower in their preferred language at the right time of day.'],
              ['40% higher promise rate', 'Sentiment-aware scripts adapt mid-call to secure more commitments.'],
              ['Zero RBI violations', 'Built-in DNC, calling-hour, and call-cap enforcement on every outbound.'],
              ['Complete audit trail', 'Every action timestamped, every transcript stored, every escalation logged.'],
            ].map(([title, desc]) => (
              <li key={title} className="flex gap-3">
                <Check size={14} className="text-foreground shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-foreground">{title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed max-w-sm">{desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-[11px] text-muted-foreground">
          Trusted by collections teams at NBFCs and retail banks across India.
        </p>
      </div>
    </div>
  )
}
