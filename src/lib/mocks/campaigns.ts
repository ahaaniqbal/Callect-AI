import { read, write, uid } from './db'

export type CampaignStatus = 'draft' | 'running' | 'paused' | 'completed'

export interface Campaign {
  id: string
  name: string
  status: CampaignStatus
  // Cohort filter
  cohort: {
    riskLevels: ('low' | 'medium' | 'high' | 'critical')[]
    dpdMin: number
    dpdMax: number
    outstandingMin: number
    outstandingMax: number
    languages: string[]
  }
  // Agent + script
  agentId: string
  scriptName: string
  // Schedule
  startDate: string
  endDate: string
  callWindowStart: string  // "09:00"
  callWindowEnd: string
  maxCallsPerDay: number
  // Stats (mocked)
  borrowersInCohort: number
  callsMade: number
  conversions: number
  totalRecovered: number
  createdAt: string
  abTestId?: string
}

export interface ABTest {
  id: string
  campaignId: string
  scriptA: { name: string; body: string }
  scriptB: { name: string; body: string }
  splitPercent: number  // % to A
  callsA: number
  callsB: number
  conversionsA: number
  conversionsB: number
  createdAt: string
}

const SEED_CAMPAIGNS: Campaign[] = [
  {
    id: 'cmp_seed_30dpd',
    name: '30 DPD · Hindi · Friendly nudge',
    status: 'running',
    cohort: { riskLevels: ['medium', 'high'], dpdMin: 30, dpdMax: 60, outstandingMin: 5000, outstandingMax: 100000, languages: ['hi-IN'] },
    agentId: 'agent_priya',
    scriptName: 'Default friendly script',
    startDate: new Date(Date.now() - 5 * 86400000).toISOString(),
    endDate: new Date(Date.now() + 25 * 86400000).toISOString(),
    callWindowStart: '10:00',
    callWindowEnd: '18:00',
    maxCallsPerDay: 2,
    borrowersInCohort: 145,
    callsMade: 87,
    conversions: 31,
    totalRecovered: 234500,
    createdAt: new Date(Date.now() - 6 * 86400000).toISOString(),
  },
  {
    id: 'cmp_seed_critical',
    name: 'Critical · Multi-lang · Assertive',
    status: 'running',
    cohort: { riskLevels: ['critical'], dpdMin: 90, dpdMax: 365, outstandingMin: 0, outstandingMax: 1000000, languages: ['hi-IN', 'en-IN', 'ta-IN'] },
    agentId: 'agent_rhea',
    scriptName: 'Critical recovery assertive',
    startDate: new Date(Date.now() - 12 * 86400000).toISOString(),
    endDate: new Date(Date.now() + 18 * 86400000).toISOString(),
    callWindowStart: '08:00',
    callWindowEnd: '19:00',
    maxCallsPerDay: 3,
    borrowersInCohort: 42,
    callsMade: 56,
    conversions: 9,
    totalRecovered: 487000,
    createdAt: new Date(Date.now() - 13 * 86400000).toISOString(),
  },
  {
    id: 'cmp_seed_paid',
    name: '15 DPD · Early-stage soft touch',
    status: 'completed',
    cohort: { riskLevels: ['low'], dpdMin: 15, dpdMax: 29, outstandingMin: 1000, outstandingMax: 50000, languages: ['hi-IN', 'en-IN'] },
    agentId: 'agent_anjali',
    scriptName: 'Soft-touch early stage',
    startDate: new Date(Date.now() - 30 * 86400000).toISOString(),
    endDate: new Date(Date.now() - 5 * 86400000).toISOString(),
    callWindowStart: '11:00',
    callWindowEnd: '17:00',
    maxCallsPerDay: 1,
    borrowersInCohort: 87,
    callsMade: 82,
    conversions: 51,
    totalRecovered: 412300,
    createdAt: new Date(Date.now() - 35 * 86400000).toISOString(),
  },
  {
    id: 'cmp_seed_draft',
    name: 'Weekend follow-up · Tamil',
    status: 'draft',
    cohort: { riskLevels: ['medium'], dpdMin: 45, dpdMax: 90, outstandingMin: 10000, outstandingMax: 200000, languages: ['ta-IN'] },
    agentId: 'agent_anjali',
    scriptName: 'Weekend Tamil casual',
    startDate: new Date(Date.now() + 2 * 86400000).toISOString(),
    endDate: new Date(Date.now() + 30 * 86400000).toISOString(),
    callWindowStart: '10:00',
    callWindowEnd: '18:00',
    maxCallsPerDay: 1,
    borrowersInCohort: 38,
    callsMade: 0,
    conversions: 0,
    totalRecovered: 0,
    createdAt: new Date(Date.now() - 1 * 86400000).toISOString(),
  },
]

const SEED_AB_TESTS: ABTest[] = [
  {
    id: 'ab_seed_1',
    campaignId: 'cmp_seed_30dpd',
    scriptA: { name: 'Friendly opener', body: 'Namaste {{name}} ji, Priya bol rahi hoon. Kya aap thoda time de sakte hain?' },
    scriptB: { name: 'Direct opener', body: 'Namaste {{name}} ji, aapka EMI {{amount}} pending hai. Aaj pay karenge?' },
    splitPercent: 50,
    callsA: 42,
    callsB: 45,
    conversionsA: 17,
    conversionsB: 14,
    createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
  },
]

export const campaignsApi = {
  list(orgId: string): Campaign[] {
    return read<Campaign[]>(orgId, 'campaigns', SEED_CAMPAIGNS)
  },
  get(orgId: string, id: string): Campaign | undefined {
    return read<Campaign[]>(orgId, 'campaigns', SEED_CAMPAIGNS).find(c => c.id === id)
  },
  create(orgId: string, data: Omit<Campaign, 'id' | 'createdAt' | 'callsMade' | 'conversions' | 'totalRecovered'>): Campaign {
    const list = read<Campaign[]>(orgId, 'campaigns', SEED_CAMPAIGNS)
    const c: Campaign = {
      ...data,
      id: uid('cmp'),
      callsMade: 0,
      conversions: 0,
      totalRecovered: 0,
      createdAt: new Date().toISOString(),
    }
    list.unshift(c)
    write(orgId, 'campaigns', list)
    return c
  },
  update(orgId: string, id: string, patch: Partial<Campaign>): Campaign | undefined {
    const list = read<Campaign[]>(orgId, 'campaigns', SEED_CAMPAIGNS)
    const idx = list.findIndex(c => c.id === id)
    if (idx === -1) return undefined
    list[idx] = { ...list[idx], ...patch }
    write(orgId, 'campaigns', list)
    return list[idx]
  },

  // A/B
  getAbTest(orgId: string, campaignId: string): ABTest | undefined {
    return read<ABTest[]>(orgId, 'ab_tests', SEED_AB_TESTS).find(t => t.campaignId === campaignId)
  },
  saveAbTest(orgId: string, test: ABTest) {
    const list = read<ABTest[]>(orgId, 'ab_tests', SEED_AB_TESTS)
    const idx = list.findIndex(t => t.id === test.id)
    if (idx === -1) list.unshift(test)
    else list[idx] = test
    write(orgId, 'ab_tests', list)
  },
}
