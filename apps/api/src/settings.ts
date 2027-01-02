import { Controller, Get, Injectable } from '@nestjs/common'
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import { createTransport, type Transporter } from 'nodemailer'
import { z } from 'zod'
import { Db, validate } from './core'

// Platform settings that admins manage from the dashboard: general details, email (SMTP), the payment gateway
// and sign-in options. Each section is one row in the `settings` table. Secrets (passwords and API secrets) are
// encrypted with a key derived from SETTINGS_SECRET, or JWT_SECRET when that is not set, and are never returned
// to the browser. When a section has no saved value, the server's environment variables still apply.

const text = (max = 180) => z.string().trim().max(max)
const secret = z.string().max(500).optional()
const profile = z.union([z.string().trim().max(300).regex(/^https:\/\/[^\s<>"']+$/, 'Social links must start with https://'), z.literal('')]).default('')
/** Social profiles shown in the website footer and in emails. */
export const socialKeys = ['instagram', 'facebook', 'youtube', 'pinterest', 'x', 'linkedin'] as const

const schemas = {
  general: z.object({ siteName: text(80), supportEmail: z.union([z.email().max(190), z.literal('')]), supportPhone: text(30), whatsapp: text(30), address: text(300),
    instagram: profile, facebook: profile, youtube: profile, pinterest: profile, x: profile, linkedin: profile }),
  email: z.object({
    enabled: z.boolean(), host: text(190), port: z.number().int().min(1).max(65535), security: z.enum(['ssl', 'starttls', 'none']),
    user: text(190), password: secret, fromName: text(80), fromEmail: z.union([z.email().max(190), z.literal('')]),
  }),
  payments: z.object({
    razorpayEnabled: z.boolean(), razorpayKeyId: z.union([z.string().trim().regex(/^rzp_(test|live)_[A-Za-z0-9]{6,40}$/, 'Razorpay key IDs start with rzp_test_ or rzp_live_.'), z.literal('')]),
    razorpayKeySecret: secret, razorpayWebhookSecret: secret, offlineEnabled: z.boolean(), currency: z.literal('INR'),
  }),
  signin: z.object({ registrationOpen: z.boolean(), googleEnabled: z.boolean(), googleClientId: text(190), googleClientSecret: secret }),
}
type Sections = { [K in keyof typeof schemas]: z.infer<typeof schemas[K]> }
export type SectionName = keyof Sections
const SECRETS: Record<SectionName, string[]> = { general: [], email: ['password'], payments: ['razorpayKeySecret', 'razorpayWebhookSecret'], signin: ['googleClientSecret'] }

const defaults: Sections = {
  general: { siteName: 'InviteIdeas', supportEmail: '', supportPhone: '', whatsapp: '', address: '', instagram: '', facebook: '', youtube: '', pinterest: '', x: '', linkedin: '' },
  email: { enabled: false, host: '', port: 587, security: 'starttls', user: '', fromName: 'InviteIdeas', fromEmail: '' },
  payments: { razorpayEnabled: false, razorpayKeyId: '', offlineEnabled: true, currency: 'INR' },
  signin: { registrationOpen: true, googleEnabled: false, googleClientId: '' },
}

function cipherKey() {
  const base = process.env.SETTINGS_SECRET || process.env.JWT_SECRET
  if (!base) throw new Error('Set SETTINGS_SECRET or JWT_SECRET to store settings.')
  return createHash('sha256').update('inviteideas-settings:' + base).digest()
}
function seal(value: string) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', cipherKey(), iv)
  const data = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()])
  return ['v1', iv.toString('base64'), cipher.getAuthTag().toString('base64'), data.toString('base64')].join(':')
}
function open(value: string) {
  try {
    const [version, iv, tag, data] = value.split(':')
    if (version !== 'v1') return ''
    const decipher = createDecipheriv('aes-256-gcm', cipherKey(), Buffer.from(iv, 'base64'))
    decipher.setAuthTag(Buffer.from(tag, 'base64'))
    return Buffer.concat([decipher.update(Buffer.from(data, 'base64')), decipher.final()]).toString('utf8')
  } catch {
    // The key changed since this secret was saved: treat it as not set, so the admin can enter it again.
    return ''
  }
}

type Stored = Record<string, unknown>

@Injectable()
export class Settings {
  private cache = new Map<SectionName, { at: number; value: Stored }>()
  constructor(private readonly db: Db) {}

  private async raw(section: SectionName): Promise<Stored | undefined> {
    const hit = this.cache.get(section)
    if (hit && Date.now() - hit.at < 30_000) return hit.value
    const row = await this.db.setting.findUnique({ where: { key: 'platform:' + section } })
    const value = row?.value && typeof row.value === 'object' && !Array.isArray(row.value) ? row.value as Stored : undefined
    if (value) this.cache.set(section, { at: Date.now(), value })
    return value
  }

  /** The section with secrets decrypted, for server use only. */
  async read<K extends SectionName>(section: K): Promise<(Sections[K] & Record<string, string | undefined>) & { saved: boolean }> {
    const stored = await this.raw(section)
    const value: Record<string, unknown> = { ...defaults[section], ...stored }
    for (const key of SECRETS[section]) value[key] = typeof stored?.[key] === 'string' ? open(stored[key] as string) : ''
    return { ...value, saved: Boolean(stored) } as never
  }

  /** The section for the admin screen: secrets become "is it set?" flags. */
  async view(section: SectionName) {
    const value: Record<string, unknown> = await this.read(section)
    const secrets: Record<string, boolean> = {}
    for (const key of SECRETS[section]) { secrets[key] = Boolean(value[key]); delete value[key] }
    return { ...value, secrets }
  }

  async save(section: SectionName, raw: unknown, clear: string[] = []) {
    const input = validate(schemas[section] as z.ZodType<Record<string, unknown>>, raw)
    const stored = await this.raw(section) || {}
    const next: Record<string, unknown> = { ...input }
    for (const key of SECRETS[section]) {
      const typed = input[key]
      if (clear.includes(key)) delete next[key]
      else if (typeof typed === 'string' && typed.trim()) next[key] = seal(typed.trim())
      else if (typeof stored[key] === 'string') next[key] = stored[key]
      else delete next[key]
    }
    await this.db.setting.upsert({ where: { key: 'platform:' + section }, create: { key: 'platform:' + section, value: next as object }, update: { value: next as object } })
    this.cache.delete(section)
  }

  /** SMTP from the dashboard when it is switched on, otherwise SMTP_URL and MAIL_FROM from the environment. */
  async mailer(): Promise<{ transport: Transporter; from: string | { name: string; address: string } } | undefined> {
    const email = await this.read('email')
    if (email.enabled && email.host && email.fromEmail) {
      const transport = createTransport({
        host: email.host, port: email.port, secure: email.security === 'ssl', requireTLS: email.security === 'starttls',
        auth: email.user ? { user: email.user, pass: email.password || '' } : undefined, connectionTimeout: 10_000,
      })
      return { transport, from: email.fromName ? { name: email.fromName, address: email.fromEmail } : email.fromEmail }
    }
    if (email.saved && email.enabled === false && email.host) return undefined
    if (process.env.SMTP_URL && process.env.MAIL_FROM) return { transport: createTransport(process.env.SMTP_URL), from: process.env.MAIL_FROM }
    return undefined
  }

  /** Razorpay keys from the dashboard when it is switched on, otherwise from the environment. */
  async razorpay(): Promise<{ keyId: string; keySecret: string; webhookSecret?: string } | undefined> {
    const payments = await this.read('payments')
    if (payments.saved) {
      if (!payments.razorpayEnabled) return undefined
      if (payments.razorpayKeyId && payments.razorpayKeySecret) return { keyId: payments.razorpayKeyId, keySecret: payments.razorpayKeySecret, webhookSecret: payments.razorpayWebhookSecret || process.env.RAZORPAY_WEBHOOK_SECRET }
    }
    const { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET } = process.env
    return RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET ? { keyId: RAZORPAY_KEY_ID, keySecret: RAZORPAY_KEY_SECRET, webhookSecret: RAZORPAY_WEBHOOK_SECRET } : undefined
  }

  async offlinePayments() {
    const payments = await this.read('payments')
    return payments.saved ? payments.offlineEnabled : true
  }

  /** Google sign-in credentials, or undefined when Google sign-in is off. */
  async google(): Promise<{ clientId: string; clientSecret: string } | undefined> {
    const signin = await this.read('signin')
    if (signin.saved) {
      if (!signin.googleEnabled) return undefined
      if (signin.googleClientId && signin.googleClientSecret) return { clientId: signin.googleClientId, clientSecret: signin.googleClientSecret }
    }
    const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = process.env
    return GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET ? { clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET } : undefined
  }

  async registrationOpen() {
    return (await this.read('signin')).registrationOpen !== false
  }

  /** Public business details: site name, support contacts and social profile links (no secrets). */
  async brand() {
    const general = await this.read('general')
    const social: Record<string, string> = {}
    for (const key of socialKeys) if (general[key]) social[key] = general[key] as string
    const digits = String(general.whatsapp || '').replace(/\D/g, '')
    if (digits.length >= 8) social.whatsapp = 'https://wa.me/' + digits
    return {
      siteName: general.siteName || 'InviteIdeas', supportEmail: general.supportEmail || process.env.SUPPORT_EMAIL || '',
      supportPhone: general.supportPhone, whatsapp: general.whatsapp, social,
    }
  }

  /** Where each service gets its configuration from, for the status cards on the settings page. */
  async status() {
    const [email, payments, signin] = await Promise.all([this.read('email'), this.read('payments'), this.read('signin')])
    const source = (dashboard: boolean, env: boolean) => dashboard ? 'dashboard' : env ? 'environment' : 'off'
    return {
      email: source(Boolean(email.enabled && email.host && email.fromEmail), !(email.saved && !email.enabled && email.host) && Boolean(process.env.SMTP_URL && process.env.MAIL_FROM)),
      razorpay: payments.saved && !payments.razorpayEnabled ? 'off' : source(Boolean(payments.razorpayEnabled && payments.razorpayKeyId && payments.razorpayKeySecret), Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET)),
      webhook: Boolean(payments.razorpayWebhookSecret || process.env.RAZORPAY_WEBHOOK_SECRET),
      google: signin.saved && !signin.googleEnabled ? 'off' : source(Boolean(signin.googleEnabled && signin.googleClientId && signin.googleClientSecret), Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)),
      offline: payments.saved ? payments.offlineEnabled : true,
      registration: signin.registrationOpen !== false,
    }
  }
}

@Controller()
export class PublicSettingsController {
  constructor(private readonly settings: Settings) {}

  /** What the sign-in page needs to know: no secrets. */
  @Get('auth/options')
  async options() {
    const [google, registration, brand] = await Promise.all([this.settings.google(), this.settings.registrationOpen(), this.settings.brand()])
    return { google: Boolean(google), registration, ...brand }
  }
}

export const settingsInput = {
  section: z.enum(['general', 'email', 'payments', 'signin']),
  body: z.object({ values: z.record(z.string(), z.unknown()), clear: z.array(z.string().max(40)).max(5).default([]) }),
}
