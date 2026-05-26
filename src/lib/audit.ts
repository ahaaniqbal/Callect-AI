// Audit log helper — every mutation across the app calls logAudit().
// Stored per-org in localStorage; read by the /audit page.

import { read, write, uid } from './mocks/db'
import { getStoredSession } from './auth'
import { getCurrentOrgId } from './org'

export type AuditAction =
  | 'call.triggered'
  | 'call.ended'
  | 'call.escalated'
  | 'customer.created'
  | 'customer.updated'
  | 'customer.deleted'
  | 'customer.dnc_added'
  | 'customer.dnc_removed'
  | 'customer.imported_bulk'
  | 'agent.tested'
  | 'agent.script_updated'
  | 'payment.link_generated'
  | 'payment.whatsapp_sent'
  | 'payment.promise_moved'
  | 'payment.reconciled'
  | 'campaign.created'
  | 'campaign.started'
  | 'campaign.paused'
  | 'campaign.completed'
  | 'compliance.bulk_dnc_add'
  | 'compliance.phrase_added'
  | 'compliance.phrase_removed'
  | 'report.generated'
  | 'report.scheduled'
  | 'settings.updated'
  | 'auth.login'
  | 'auth.logout'

export interface AuditEntry {
  id: string
  action: AuditAction
  target?: string         // e.g. customer ID, call ID
  targetLabel?: string    // human label
  actorId: string
  actorName: string
  actorRole: string
  meta?: Record<string, any>
  createdAt: string
}

const NAME = 'audit_log'
const MAX_ENTRIES = 500

const SEED: AuditEntry[] = []

export function logAudit(action: AuditAction, opts: { target?: string; targetLabel?: string; meta?: Record<string, any> } = {}) {
  const orgId = getCurrentOrgId()
  if (!orgId) return
  const sess = getStoredSession()
  const entry: AuditEntry = {
    id: uid('aud'),
    action,
    target: opts.target,
    targetLabel: opts.targetLabel,
    actorId: sess?.user.id || 'system',
    actorName: sess?.user.name || 'System',
    actorRole: sess?.user.role || 'system',
    meta: opts.meta,
    createdAt: new Date().toISOString(),
  }
  const current = read<AuditEntry[]>(orgId, NAME, SEED)
  const next = [entry, ...current].slice(0, MAX_ENTRIES)
  write(orgId, NAME, next)
}

export function getAuditEntries(orgId: string): AuditEntry[] {
  return read<AuditEntry[]>(orgId, NAME, SEED)
}

export function clearAudit(orgId: string) {
  write<AuditEntry[]>(orgId, NAME, [])
}

// Pretty labels for UI
export const ACTION_LABELS: Record<AuditAction, string> = {
  'call.triggered':        'Call triggered',
  'call.ended':            'Call ended',
  'call.escalated':        'Call escalated to human',
  'customer.created':      'Customer added',
  'customer.updated':      'Customer updated',
  'customer.deleted':      'Customer deleted',
  'customer.dnc_added':    'Added to DNC list',
  'customer.dnc_removed':  'Removed from DNC list',
  'customer.imported_bulk':'Bulk customer import',
  'agent.tested':          'AI agent test call',
  'agent.script_updated':  'Agent script updated',
  'payment.link_generated':'Payment link generated',
  'payment.whatsapp_sent': 'WhatsApp message sent',
  'payment.promise_moved': 'Promise status updated',
  'payment.reconciled':    'Payment reconciled',
  'campaign.created':      'Campaign created',
  'campaign.started':      'Campaign started',
  'campaign.paused':       'Campaign paused',
  'campaign.completed':    'Campaign completed',
  'compliance.bulk_dnc_add':'Bulk DNC add',
  'compliance.phrase_added':'Prohibited phrase added',
  'compliance.phrase_removed':'Prohibited phrase removed',
  'report.generated':      'Report generated',
  'report.scheduled':      'Report scheduled',
  'settings.updated':      'Settings updated',
  'auth.login':            'User signed in',
  'auth.logout':           'User signed out',
}

export const ACTION_CATEGORY: Record<AuditAction, 'calls' | 'customers' | 'agents' | 'payments' | 'campaigns' | 'compliance' | 'reports' | 'settings' | 'auth'> = {
  'call.triggered': 'calls', 'call.ended': 'calls', 'call.escalated': 'calls',
  'customer.created': 'customers', 'customer.updated': 'customers', 'customer.deleted': 'customers',
  'customer.dnc_added': 'compliance', 'customer.dnc_removed': 'compliance', 'customer.imported_bulk': 'customers',
  'agent.tested': 'agents', 'agent.script_updated': 'agents',
  'payment.link_generated': 'payments', 'payment.whatsapp_sent': 'payments',
  'payment.promise_moved': 'payments', 'payment.reconciled': 'payments',
  'campaign.created': 'campaigns', 'campaign.started': 'campaigns',
  'campaign.paused': 'campaigns', 'campaign.completed': 'campaigns',
  'compliance.bulk_dnc_add': 'compliance', 'compliance.phrase_added': 'compliance', 'compliance.phrase_removed': 'compliance',
  'report.generated': 'reports', 'report.scheduled': 'reports',
  'settings.updated': 'settings',
  'auth.login': 'auth', 'auth.logout': 'auth',
}
