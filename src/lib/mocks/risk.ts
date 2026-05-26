// Predictive risk scoring — deterministic per customer for stable demos
import type { Customer } from '@/lib/api'

export interface RiskFactor {
  label: string
  weight: number       // 0..1
  contribution: number // -100..100 to the score
}

export interface RiskAnalysis {
  customerId: string
  score: number        // 0-100 (higher = riskier)
  band: 'low' | 'medium' | 'high' | 'critical'
  factors: RiskFactor[]
  recommendation: string
}

function deterministicNoise(seed: string, range: number): number {
  let h = 0
  for (let i = 0; i < seed.length; i++) {
    h = ((h << 5) - h) + seed.charCodeAt(i)
    h |= 0
  }
  return ((Math.abs(h) % 1000) / 1000 - 0.5) * range
}

export function analyzeRisk(customer: Customer): RiskAnalysis {
  // DPD weight (40%)
  const dpdScore = Math.min(100, customer.days_past_due * 1.2)
  const dpdContribution = dpdScore * 0.4

  // Outstanding amount weight (15%)
  const amountScore = Math.min(100, (customer.outstanding_amount / 1000) * 0.5)
  const amountContribution = amountScore * 0.15

  // Prior calls without success (15%)
  const callScore = Math.min(100, customer.total_calls_made * 8)
  const callContribution = callScore * 0.15

  // Last outcome (15%)
  const outcomeWeights: Record<string, number> = {
    refused: 80, abusive: 95, escalated: 70, callback_requested: 40,
    not_reachable: 60, promise_to_pay: 30, already_paid: 5,
  }
  const outcomeScore = customer.last_call_outcome ? (outcomeWeights[customer.last_call_outcome] ?? 50) : 50
  const outcomeContribution = outcomeScore * 0.15

  // Consent / DNC (10%)
  const consentScore = customer.is_dnc ? 100 : customer.consent_given ? 20 : 60
  const consentContribution = consentScore * 0.1

  // Sentiment trend (5%) — deterministic noise
  const trendScore = 50 + deterministicNoise(customer.id + '_trend', 80)
  const trendContribution = Math.max(0, Math.min(100, trendScore)) * 0.05

  const total = Math.round(dpdContribution + amountContribution + callContribution + outcomeContribution + consentContribution + trendContribution)
  const score = Math.max(0, Math.min(100, total))

  let band: RiskAnalysis['band'] = 'low'
  if (score >= 80) band = 'critical'
  else if (score >= 60) band = 'high'
  else if (score >= 40) band = 'medium'

  const factors: RiskFactor[] = [
    { label: `${customer.days_past_due} days past due`, weight: 0.4, contribution: dpdContribution },
    { label: `Outstanding: ₹${customer.outstanding_amount.toLocaleString('en-IN')}`, weight: 0.15, contribution: amountContribution },
    { label: `${customer.total_calls_made} prior calls`, weight: 0.15, contribution: callContribution },
    { label: `Last outcome: ${customer.last_call_outcome || 'n/a'}`, weight: 0.15, contribution: outcomeContribution },
    { label: customer.is_dnc ? 'On DNC list' : customer.consent_given ? 'Consent on file' : 'No consent recorded', weight: 0.1, contribution: consentContribution },
    { label: 'Sentiment trend (last 30d)', weight: 0.05, contribution: trendContribution },
  ].sort((a, b) => b.contribution - a.contribution)

  let recommendation = ''
  if (band === 'critical') recommendation = 'Immediate human escalation. Send legal notice & schedule field visit.'
  else if (band === 'high') recommendation = 'Daily multi-channel outreach (call + WhatsApp). Pre-approved settlement offer.'
  else if (band === 'medium') recommendation = 'Run AI voice campaign with empathetic agent. Offer EMI restructure.'
  else recommendation = 'Standard reminder cadence. Generate payment link via WhatsApp.'

  return { customerId: customer.id, score, band, factors, recommendation }
}
