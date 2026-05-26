import { read, write, uid } from './db'

export interface PaymentLink {
  id: string
  url: string
  customerId: string
  customerName: string
  customerPhone: string
  amount: number
  expiresAt: string
  status: 'pending' | 'paid' | 'expired' | 'cancelled'
  createdAt: string
  paidAt?: string
  utr?: string
}

export type PromiseStage = 'pending' | 'confirmed' | 'broken' | 'honored'

export interface PaymentPromise {
  id: string
  customerId: string
  customerName: string
  customerPhone: string
  amount: number
  promisedDate: string
  stage: PromiseStage
  callId?: string
  notes?: string
  createdAt: string
  movedAt?: string
}

export interface BankReceipt {
  id: string
  utr: string
  amount: number
  payerName: string
  receivedAt: string
  matchedPromiseId?: string
}

export interface WhatsAppTemplate {
  id: string
  name: string
  body: string
  language: string
  createdAt: string
}

const SEED_LINKS: PaymentLink[] = []
const SEED_PROMISES: PaymentPromise[] = []
const SEED_RECEIPTS: BankReceipt[] = []

const SEED_TEMPLATES: WhatsAppTemplate[] = [
  {
    id: 'tpl_reminder',
    name: 'Friendly payment reminder',
    language: 'en-IN',
    body: 'Hello {{name}}, this is a friendly reminder from {{bank}}. Your EMI of ₹{{amount}} for loan {{account}} is due. Please pay using this secure link: {{link}}\n\nThank you!',
    createdAt: '2025-01-01T00:00:00Z',
  },
  {
    id: 'tpl_promise',
    name: 'Promise confirmation (Hindi)',
    language: 'hi-IN',
    body: 'Namaste {{name}} ji, aapne ₹{{amount}} kal tak pay karne ki promise di hai. Yeh link use karein: {{link}}\n\nDhanyavaad - {{bank}}',
    createdAt: '2025-01-01T00:00:00Z',
  },
  {
    id: 'tpl_overdue',
    name: 'Overdue notice',
    language: 'en-IN',
    body: 'Dear {{name}},\n\nYour loan account {{account}} is now overdue. Outstanding: ₹{{amount}}.\n\nKindly clear the dues to avoid impact on your credit score. Pay now: {{link}}\n\n— {{bank}} Recovery Team',
    createdAt: '2025-01-01T00:00:00Z',
  },
]

export const paymentsApi = {
  // Links
  listLinks(orgId: string): PaymentLink[] {
    return read<PaymentLink[]>(orgId, 'payment_links', SEED_LINKS)
  },
  createLink(orgId: string, data: Omit<PaymentLink, 'id' | 'url' | 'createdAt' | 'status'>): PaymentLink {
    const id = uid('plink')
    const link: PaymentLink = {
      ...data,
      id,
      url: `https://rzp.io/i/${id.replace('plink_', 'rzp_test_')}`,
      status: 'pending',
      createdAt: new Date().toISOString(),
    }
    const list = read<PaymentLink[]>(orgId, 'payment_links', SEED_LINKS)
    list.unshift(link)
    write(orgId, 'payment_links', list)
    return link
  },
  updateLinkStatus(orgId: string, id: string, status: PaymentLink['status']) {
    const list = read<PaymentLink[]>(orgId, 'payment_links', SEED_LINKS)
    const idx = list.findIndex(l => l.id === id)
    if (idx !== -1) {
      list[idx].status = status
      if (status === 'paid') list[idx].paidAt = new Date().toISOString()
      write(orgId, 'payment_links', list)
    }
  },

  // Promises
  listPromises(orgId: string, seed?: PaymentPromise[]): PaymentPromise[] {
    return read<PaymentPromise[]>(orgId, 'promises', seed ?? SEED_PROMISES)
  },
  setPromises(orgId: string, list: PaymentPromise[]) {
    write(orgId, 'promises', list)
  },
  movePromise(orgId: string, id: string, stage: PromiseStage) {
    const list = read<PaymentPromise[]>(orgId, 'promises', SEED_PROMISES)
    const idx = list.findIndex(p => p.id === id)
    if (idx !== -1) {
      list[idx].stage = stage
      list[idx].movedAt = new Date().toISOString()
      write(orgId, 'promises', list)
    }
  },
  addPromise(orgId: string, promise: Omit<PaymentPromise, 'id' | 'createdAt'>): PaymentPromise {
    const list = read<PaymentPromise[]>(orgId, 'promises', SEED_PROMISES)
    const p: PaymentPromise = { ...promise, id: uid('prom'), createdAt: new Date().toISOString() }
    list.unshift(p)
    write(orgId, 'promises', list)
    return p
  },

  // Receipts
  listReceipts(orgId: string): BankReceipt[] {
    return read<BankReceipt[]>(orgId, 'receipts', SEED_RECEIPTS)
  },
  setReceipts(orgId: string, list: BankReceipt[]) {
    write(orgId, 'receipts', list)
  },

  // Templates
  listTemplates(orgId: string): WhatsAppTemplate[] {
    return read<WhatsAppTemplate[]>(orgId, 'whatsapp_templates', SEED_TEMPLATES)
  },
  addTemplate(orgId: string, tpl: Omit<WhatsAppTemplate, 'id' | 'createdAt'>): WhatsAppTemplate {
    const list = read<WhatsAppTemplate[]>(orgId, 'whatsapp_templates', SEED_TEMPLATES)
    const t: WhatsAppTemplate = { ...tpl, id: uid('tpl'), createdAt: new Date().toISOString() }
    list.unshift(t)
    write(orgId, 'whatsapp_templates', list)
    return t
  },
}
