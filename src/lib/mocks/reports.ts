import { read, write, uid } from './db'

export interface ScheduledReport {
  id: string
  name: string
  type: 'recovery_summary' | 'compliance' | 'campaign_performance' | 'audit_export'
  frequency: 'daily' | 'weekly' | 'monthly'
  format: 'csv' | 'pdf'
  recipients: string[]
  lastGeneratedAt?: string
  active: boolean
  createdAt: string
}

const SEED: ScheduledReport[] = [
  {
    id: 'rpt_seed_daily',
    name: 'Daily recovery summary',
    type: 'recovery_summary',
    frequency: 'daily',
    format: 'csv',
    recipients: ['ops@demo.bank'],
    lastGeneratedAt: new Date(Date.now() - 6 * 3600 * 1000).toISOString(),
    active: true,
    createdAt: '2025-01-15T00:00:00Z',
  },
  {
    id: 'rpt_seed_compliance',
    name: 'Weekly compliance digest',
    type: 'compliance',
    frequency: 'weekly',
    format: 'pdf',
    recipients: ['compliance@demo.bank', 'auditor@demo.bank'],
    lastGeneratedAt: new Date(Date.now() - 3 * 86400 * 1000).toISOString(),
    active: true,
    createdAt: '2025-02-01T00:00:00Z',
  },
]

export const reportsApi = {
  list(orgId: string): ScheduledReport[] {
    return read<ScheduledReport[]>(orgId, 'scheduled_reports', SEED)
  },
  add(orgId: string, data: Omit<ScheduledReport, 'id' | 'createdAt'>): ScheduledReport {
    const list = read<ScheduledReport[]>(orgId, 'scheduled_reports', SEED)
    const r: ScheduledReport = { ...data, id: uid('rpt'), createdAt: new Date().toISOString() }
    list.unshift(r)
    write(orgId, 'scheduled_reports', list)
    return r
  },
  remove(orgId: string, id: string) {
    const list = read<ScheduledReport[]>(orgId, 'scheduled_reports', SEED).filter(r => r.id !== id)
    write(orgId, 'scheduled_reports', list)
  },
  toggle(orgId: string, id: string) {
    const list = read<ScheduledReport[]>(orgId, 'scheduled_reports', SEED)
    const idx = list.findIndex(r => r.id === id)
    if (idx !== -1) {
      list[idx].active = !list[idx].active
      write(orgId, 'scheduled_reports', list)
    }
  },
}
