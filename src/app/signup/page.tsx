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

  useEffect(() => { if (session) router.replace('/') }, [session, router])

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
    <div className="min-h-screen flex bg-bg-weak-50">
      <div className="w-full lg:w-[44%] flex items-center justify-center px-6 py-10 relative bg-bg-white-0">
        <Link href="/" className="absolute top-6 left-6 flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-primary-base flex items-center justify-center shadow-button">
            <span className="text-white text-[11px] font-bold">LR</span>
          </div>
          <span className="text-[15px] font-medium text-text-strong-950 tracking-tight">LoanRecovery</span>
        </Link>

        <div className="w-full max-w-[360px]">
          <h1 className="hero-title text-[52px]">Create your<br/>workspace</h1>
          <p className="text-[14px] text-text-sub-600 mt-3 leading-relaxed">
            Five quick steps after this and you&apos;ll be calling borrowers in minutes.
          </p>

          <form onSubmit={submit} className="space-y-4 mt-8">
            <div className="space-y-1.5">
              <label className="text-[12px] font-medium text-text-strong-950">Your name</label>
              <input required className="input" placeholder="Faiz Aslam" value={name} onChange={e => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-[12px] font-medium text-text-strong-950">Work email</label>
              <input required type="email" className="input" placeholder="you@bank.com" value={email} onChange={e => setEmail(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-[12px] font-medium text-text-strong-950">Bank / NBFC</label>
              <input required className="input" placeholder="Acme Finance Ltd" value={orgName} onChange={e => setOrgName(e.target.value)} />
            </div>

            <button type="submit" disabled={submitting || !name || !email || !orgName} className="btn-primary w-full !h-10">
              {submitting ? 'Creating…' : <>Continue <ArrowRight size={14} /></>}
            </button>
          </form>

          <p className="mt-8 text-[12px] text-text-sub-600">
            Already have an account?{' '}
            <Link href="/login" className="font-medium text-primary-darker hover:text-primary-base">Sign in →</Link>
          </p>
        </div>
      </div>

      <div className="hidden lg:flex w-[56%] flex-col justify-between p-14 bg-bg-weak-50 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse 50% 40% at 30% 80%, var(--primary-lighter), transparent 65%)' }} />
        <span className="eyebrow relative">Why teams switch</span>

        <div className="relative max-w-lg">
          <h2 className="hero-title text-[64px] leading-[1]">
            From <em className="not-italic text-text-soft-400">manual calls</em><br/>
            to AI-led recovery<br/>
            in under <span className="text-primary-darker">a day</span>.
          </h2>

          <ul className="mt-10 space-y-5">
            {[
              ['3× more contact attempts',  'AI calls every borrower in their preferred language at the right time of day.'],
              ['40% higher promise rate',   'Sentiment-aware scripts adapt mid-call to secure more commitments.'],
              ['Zero RBI violations',       'Built-in DNC, calling-hour, and call-cap enforcement on every outbound.'],
              ['Complete audit trail',      'Every action timestamped, every transcript stored, every escalation logged.'],
            ].map(([title, desc]) => (
              <li key={title} className="flex gap-3">
                <div className="w-5 h-5 rounded-full bg-primary-lighter flex items-center justify-center shrink-0 mt-0.5">
                  <Check size={11} className="text-primary-darker" strokeWidth={2.5} />
                </div>
                <div>
                  <p className="text-[14px] font-medium text-text-strong-950">{title}</p>
                  <p className="text-[12px] text-text-sub-600 mt-0.5 leading-relaxed max-w-sm">{desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-[11px] text-text-soft-400 relative">
          Trusted by collections teams at NBFCs and retail banks across India.
        </p>
      </div>
    </div>
  )
}
