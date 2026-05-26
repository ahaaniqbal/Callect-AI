import { read, write } from './db'

export interface ComplianceSnapshot {
  // Live counters; recomputed daily for the mock
  callsWithinHours: number
  callsBlocked: number
  dncBlocksThisWeek: number
  prohibitedPhraseHits: number
  consentCoveragePercent: number
  complianceScore: number   // 0-100
}

export interface ProhibitedPhrase {
  phrase: string
  language: string
  severity: 'high' | 'medium' | 'low'
  addedAt: string
}

export interface DncEntry {
  phone: string
  reason: string
  addedAt: string
  addedBy: string
}

const SEED_PHRASES: ProhibitedPhrase[] = [
  { phrase: 'dhamki', language: 'hi-IN', severity: 'high', addedAt: '2025-01-01T00:00:00Z' },
  { phrase: 'ghar aayenge', language: 'hi-IN', severity: 'high', addedAt: '2025-01-01T00:00:00Z' },
  { phrase: 'police', language: 'hi-IN', severity: 'high', addedAt: '2025-01-01T00:00:00Z' },
  { phrase: 'arrest', language: 'en-IN', severity: 'high', addedAt: '2025-01-01T00:00:00Z' },
  { phrase: 'jail', language: 'en-IN', severity: 'high', addedAt: '2025-01-01T00:00:00Z' },
  { phrase: 'mar denge', language: 'hi-IN', severity: 'high', addedAt: '2025-01-01T00:00:00Z' },
  { phrase: 'badnaam', language: 'hi-IN', severity: 'medium', addedAt: '2025-01-01T00:00:00Z' },
]

const SEED_DNC_EXTRA: DncEntry[] = [
  { phone: '+919876543210', reason: 'Borrower request', addedAt: '2025-05-12T08:23:00Z', addedBy: 'Admin' },
  { phone: '+919812345678', reason: 'Legal notice received', addedAt: '2025-05-15T11:04:00Z', addedBy: 'Compliance' },
  { phone: '+919900112233', reason: 'Borrower request', addedAt: '2025-05-18T14:50:00Z', addedBy: 'Admin' },
]

export const complianceApi = {
  // Snapshot is computed by the page from real call/customer data + the
  // mocked counters below. We just persist the mocked offsets.
  getMockedCounters(orgId: string) {
    return read(orgId, 'compliance_counters', {
      callsBlocked: 23,
      dncBlocksThisWeek: 7,
      prohibitedPhraseHits: 2,
    })
  },

  listPhrases(orgId: string): ProhibitedPhrase[] {
    return read<ProhibitedPhrase[]>(orgId, 'phrases', SEED_PHRASES)
  },
  addPhrase(orgId: string, phrase: string, language: string, severity: ProhibitedPhrase['severity']) {
    const list = read<ProhibitedPhrase[]>(orgId, 'phrases', SEED_PHRASES)
    list.unshift({ phrase: phrase.trim(), language, severity, addedAt: new Date().toISOString() })
    write(orgId, 'phrases', list)
  },
  removePhrase(orgId: string, phrase: string) {
    const list = read<ProhibitedPhrase[]>(orgId, 'phrases', SEED_PHRASES).filter(p => p.phrase !== phrase)
    write(orgId, 'phrases', list)
  },

  // DNC entries beyond what's on customers (e.g. blocked numbers not in the DB)
  listExtraDnc(orgId: string): DncEntry[] {
    return read<DncEntry[]>(orgId, 'dnc_extra', SEED_DNC_EXTRA)
  },
  addExtraDnc(orgId: string, phone: string, reason: string, addedBy: string) {
    const list = read<DncEntry[]>(orgId, 'dnc_extra', SEED_DNC_EXTRA)
    list.unshift({ phone, reason, addedAt: new Date().toISOString(), addedBy })
    write(orgId, 'dnc_extra', list)
  },
  removeExtraDnc(orgId: string, phone: string) {
    const list = read<DncEntry[]>(orgId, 'dnc_extra', SEED_DNC_EXTRA).filter(d => d.phone !== phone)
    write(orgId, 'dnc_extra', list)
  },
}
