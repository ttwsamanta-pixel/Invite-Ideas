'use client'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Building2, CreditCard, KeyRound, Mail, RefreshCw, Send, ShieldCheck } from 'lucide-react'
import { api } from '../../lib/client'
import type { Run } from './types'
import { SocialIcon, socialNetworks } from '../../lib/social'

const socialHosts: Record<string, string> = { instagram: 'instagram.com', facebook: 'facebook.com', youtube: 'youtube.com/@', pinterest: 'pinterest.com', x: 'x.com', linkedin: 'linkedin.com/company' }
import { Badge, Button, Card, Copy, Field, PageHeader, Switch, Tabs, type Tone } from './ui'

type Values = Record<string, unknown> & { secrets?: Record<string, boolean>; saved?: boolean }
type Source = 'dashboard' | 'environment' | 'off'
export type SettingsData = {
  general: Values; email: Values; payments: Values; signin: Values
  status: { email: Source; razorpay: Source; google: Source; webhook: boolean; offline: boolean; registration: boolean }
}
export type SettingsTab = 'general' | 'email' | 'payments' | 'signin'

const presets = [
  { label: 'Hostinger', host: 'smtp.hostinger.com', port: 465, security: 'ssl' },
  { label: 'Gmail / Google Workspace', host: 'smtp.gmail.com', port: 587, security: 'starttls' },
  { label: 'Zoho Mail', host: 'smtp.zoho.in', port: 465, security: 'ssl' },
  { label: 'Outlook / Microsoft 365', host: 'smtp.office365.com', port: 587, security: 'starttls' },
]
const sourceLabel: Record<Source, [string, Tone]> = { dashboard: ['Connected', 'green'], environment: ['Using server config', 'blue'], off: ['Not set up', 'grey'] }

export function SettingsPage({ run, busy, tab: initialTab = 'general' }: { run: Run; busy: boolean; tab?: SettingsTab }) {
  const [data, setData] = useState<SettingsData>()
  const [error, setError] = useState('')
  const [tab, setTab] = useState<SettingsTab>(initialTab)
  const load = useCallback(() => api<SettingsData>('/admin/settings').then(setData).catch(reason => setError(reason instanceof Error ? reason.message : 'Settings could not be loaded.')), [])
  useEffect(() => { void load() }, [load])
  useEffect(() => setTab(initialTab), [initialTab])

  const save = (section: SettingsTab, values: Record<string, unknown>, clear: string[] = []) =>
    run(async () => setData(await api<SettingsData>('/admin/settings/' + section, 'PUT', { values, clear })), 'Settings saved.')

  return <>
    <PageHeader title="Settings" description="Business details, email delivery, the payment gateway and how customers sign in. Passwords and secret keys are encrypted and never shown again after saving."
      actions={<Button icon={<RefreshCw size={16} />} onClick={() => void load()}>Reload</Button>} />
    {error && <p className="aw-alert aw-alert-error">{error}</p>}
    {data && <div className="aw-service-grid">
      <Service icon={<Mail size={18} />} title="Email (SMTP)" source={data.status.email} onClick={() => setTab('email')} />
      <Service icon={<CreditCard size={18} />} title="Razorpay" source={data.status.razorpay} onClick={() => setTab('payments')} extra={data.status.razorpay !== 'off' && !data.status.webhook ? 'Webhook secret missing' : undefined} />
      <Service icon={<KeyRound size={18} />} title="Google sign-in" source={data.status.google} onClick={() => setTab('signin')} />
      <Service icon={<ShieldCheck size={18} />} title="New sign-ups" source={data.status.registration ? 'dashboard' : 'off'} label={data.status.registration ? 'Open' : 'Paused'} onClick={() => setTab('signin')} />
    </div>}
    <Tabs value={tab} onChange={setTab} tabs={[
      { value: 'general', label: 'General', icon: <Building2 size={16} /> }, { value: 'email', label: 'Email (SMTP)', icon: <Mail size={16} /> },
      { value: 'payments', label: 'Payments', icon: <CreditCard size={16} /> }, { value: 'signin', label: 'Sign-in', icon: <KeyRound size={16} /> },
    ]} />
    {!data ? !error && <Card><p className="aw-muted">Loading settings…</p></Card> : <>
      {tab === 'general' && <General key={'g' + JSON.stringify(data.general)} values={data.general} busy={busy} save={save} />}
      {tab === 'email' && <Email key={'e' + JSON.stringify(data.email)} values={data.email} source={data.status.email} busy={busy} save={save} run={run} />}
      {tab === 'payments' && <Payments key={'p' + JSON.stringify(data.payments)} values={data.payments} status={data.status} busy={busy} save={save} run={run} />}
      {tab === 'signin' && <SignIn key={'s' + JSON.stringify(data.signin)} values={data.signin} source={data.status.google} busy={busy} save={save} />}
    </>}
  </>
}

function Service({ icon, title, source, label, extra, onClick }: { icon: ReactNode; title: string; source: Source; label?: string; extra?: string; onClick: () => void }) {
  const [text, tone] = sourceLabel[source]
  return <button type="button" className="aw-service" onClick={onClick}>
    <span className="aw-service-icon">{icon}</span>
    <span><strong>{title}</strong><Badge tone={tone}>{label || text}</Badge>{extra && <small className="aw-warn">{extra}</small>}</span>
  </button>
}

type Save = (section: SettingsTab, values: Record<string, unknown>, clear?: string[]) => Promise<boolean>
const str = (value: unknown) => typeof value === 'string' ? value : ''

/** Keeps a form's values in local state, so switches and presets can change several fields at once. */
function useForm(initial: Values) {
  const [values, setValues] = useState<Record<string, unknown>>(() => { const rest: Values = { ...initial }; delete rest.secrets; delete rest.saved; return rest })
  const set = (key: string, value: unknown) => setValues(current => ({ ...current, [key]: value }))
  const input = (key: string) => ({ value: str(values[key]), onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => set(key, event.target.value) })
  return { values, set, input }
}

function SecretField({ label, name, saved, value, onChange, cleared, onClear, hint }: { label: string; name: string; saved?: boolean; value: string; onChange: (value: string) => void; cleared: boolean; onClear: (value: boolean) => void; hint?: ReactNode }) {
  return <Field label={label} hint={hint}>
    <div className="aw-secret">
      <input type="password" name={name} autoComplete="new-password" value={value} onChange={event => onChange(event.target.value)} disabled={cleared}
        placeholder={cleared ? 'Will be removed when you save' : saved ? '•••••••• saved — leave blank to keep' : 'Not set'} />
      {saved && <Button size="sm" variant={cleared ? 'secondary' : 'ghost'} onClick={() => onClear(!cleared)}>{cleared ? 'Keep' : 'Remove'}</Button>}
    </div>
  </Field>
}

/** Secret inputs: typed values are sent, blanks keep what is saved, and "Remove" clears it. */
function useSecrets(keys: string[]) {
  const [typed, setTyped] = useState<Record<string, string>>({})
  const [clear, setClear] = useState<string[]>([])
  return {
    props: (key: string, saved?: boolean) => ({ value: typed[key] || '', onChange: (value: string) => setTyped(current => ({ ...current, [key]: value })), saved, cleared: clear.includes(key), onClear: (value: boolean) => setClear(current => value ? [...current, key] : current.filter(item => item !== key)) }),
    values: () => Object.fromEntries(keys.filter(key => typed[key]?.trim() && !clear.includes(key)).map(key => [key, typed[key].trim()])),
    clear,
  }
}

function Actions({ children }: { children: ReactNode }) { return <div className="aw-form-actions">{children}</div> }

function General({ values: initial, busy, save }: { values: Values; busy: boolean; save: Save }) {
  const { values, input } = useForm(initial)
  return <Card title="Business details" description="Shown to customers in the website footer, on the contact page and in every email.">
    <form className="aw-form aw-form-grid" onSubmit={event => { event.preventDefault(); void save('general', values) }}>
      <Field label="Site name"><input required maxLength={80} {...input('siteName')} /></Field>
      <Field label="Support email"><input type="email" maxLength={190} {...input('supportEmail')} placeholder="support@yourdomain.com" /></Field>
      <Field label="Support phone"><input type="tel" maxLength={30} {...input('supportPhone')} placeholder="+91 98xxxxxx00" /></Field>
      <Field label="WhatsApp number" hint="With country code. Shown as a WhatsApp icon in the footer and emails."><input type="tel" maxLength={30} {...input('whatsapp')} placeholder="+91 98xxxxxx00" /></Field>
      <Field label="Business address" wide><textarea rows={3} maxLength={300} {...input('address')} /></Field>
      <div className="aw-field-wide aw-subhead"><strong>Social profiles</strong><small>Shown as icons in the website footer and at the bottom of every email. Leave a field empty to hide that icon.</small></div>
      {socialNetworks.filter(network => network.key !== 'whatsapp').map(network => <Field key={network.key} label={network.label}>
        <div className="aw-social-input"><span aria-hidden="true"><SocialIcon svg={network.svg} size={18} /></span>
          <input type="url" maxLength={300} pattern="https://.+" {...input(network.key)} placeholder={'https://' + socialHosts[network.key] + '/yourpage'} /></div>
      </Field>)}
      <Actions><Button variant="primary" type="submit" disabled={busy}>Save details</Button></Actions>
    </form>
  </Card>
}

function Email({ values: initial, source, busy, save, run }: { values: Values; source: Source; busy: boolean; save: Save; run: Run }) {
  const { values, set, input } = useForm(initial.saved ? initial : { ...initial, enabled: true })
  const secrets = useSecrets(['password'])
  const saved = initial.secrets || {}
  const submit = () => save('email', { ...values, port: Number(values.port) || 587, ...secrets.values() }, secrets.clear)
  return <div className="aw-settings-split">
    <Card title="SMTP server" description="Used for account activation, password reset, payment links and order receipts."
      actions={<label className="aw-switch-label"><Switch checked={Boolean(values.enabled)} label="Send email through this server" onChange={value => set('enabled', value)} /><span>{values.enabled ? 'On' : 'Off'}</span></label>}>
      {source === 'environment' && <p className="aw-alert aw-alert-info">Email currently uses the server’s SMTP_URL setting. Switch this on and save to use the details below instead.</p>}
      <form className="aw-form aw-form-grid" onSubmit={event => { event.preventDefault(); void submit() }}>
        <div className="aw-presets aw-field-wide"><span>Quick setup:</span>{presets.map(preset => <Button key={preset.label} size="sm" onClick={() => { set('host', preset.host); set('port', preset.port); set('security', preset.security) }}>{preset.label}</Button>)}</div>
        <Field label="SMTP host"><input maxLength={190} {...input('host')} placeholder="smtp.hostinger.com" required={Boolean(values.enabled)} /></Field>
        <Field label="Port"><input type="number" min={1} max={65535} value={String(values.port ?? '')} onChange={event => set('port', event.target.value)} /></Field>
        <Field label="Encryption" hint="SSL normally uses port 465; STARTTLS uses 587.">
          <select {...input('security')}><option value="ssl">SSL / TLS</option><option value="starttls">STARTTLS</option><option value="none">None (not recommended)</option></select>
        </Field>
        <Field label="Username"><input maxLength={190} autoComplete="off" {...input('user')} placeholder="no-reply@yourdomain.com" /></Field>
        <SecretField label="Password" name="smtp-password" {...secrets.props('password', saved.password)} hint="For Gmail, use an app password." />
        <Field label="Sender name"><input maxLength={80} {...input('fromName')} placeholder="InviteIdeas" /></Field>
        <Field label="Sender email" hint="Usually the same as the username."><input type="email" maxLength={190} {...input('fromEmail')} required={Boolean(values.enabled)} /></Field>
        <Actions>
          <Button variant="primary" type="submit" disabled={busy}>Save email settings</Button>
          <Button icon={<Send size={16} />} disabled={busy || source === 'off'} onClick={() => run(async () => { const result = await api<{ to: string }>('/admin/settings/email/test', 'POST'); return result }, 'Test email sent to your admin address. Check the inbox (and spam folder).')}>Send test email</Button>
        </Actions>
      </form>
    </Card>
    <Card title="Tips" className="aw-help">
      <ul>
        <li>Save first, then send a test email to your own admin address.</li>
        <li><strong>Hostinger:</strong> use the full mailbox address as the username and its mailbox password.</li>
        <li><strong>Gmail:</strong> turn on 2-step verification and create an app password.</li>
        <li>The sender email must belong to the mailbox, or many servers refuse it.</li>
      </ul>
    </Card>
  </div>
}

function Payments({ values: initial, status, busy, save, run }: { values: Values; status: SettingsData['status']; busy: boolean; save: Save; run: Run }) {
  const { values, set, input } = useForm(initial)
  const secrets = useSecrets(['razorpayKeySecret', 'razorpayWebhookSecret'])
  const saved = initial.secrets || {}
  const [origin, setOrigin] = useState('')
  useEffect(() => setOrigin(window.location.origin), [])
  const webhook = origin + '/api/payments/webhook'
  const keyId = str(values.razorpayKeyId)
  return <div className="aw-settings-split">
    <Card title="Razorpay" description="Card, UPI, net banking and wallet payments at checkout, and payment links."
      actions={<label className="aw-switch-label"><Switch checked={Boolean(values.razorpayEnabled)} label="Accept payments with Razorpay" onChange={value => set('razorpayEnabled', value)} /><span>{values.razorpayEnabled ? 'On' : 'Off'}</span></label>}>
      {status.razorpay === 'environment' && <p className="aw-alert aw-alert-info">Payments currently use the server’s Razorpay keys. Switch this on and save to use the keys below instead.</p>}
      <form className="aw-form aw-form-grid" onSubmit={event => { event.preventDefault(); void save('payments', { ...values, currency: 'INR', ...secrets.values() }, secrets.clear) }}>
        <Field label="Key ID" hint={keyId.startsWith('rzp_live_') ? <Badge tone="green">Live mode</Badge> : keyId.startsWith('rzp_test_') ? <Badge tone="amber">Test mode — no real money</Badge> : 'From Razorpay Dashboard → Account & Settings → API keys.'}>
          <input maxLength={60} autoComplete="off" {...input('razorpayKeyId')} placeholder="rzp_live_xxxxxxxxxxxx" pattern="rzp_(test|live)_[A-Za-z0-9]{6,40}" required={Boolean(values.razorpayEnabled)} />
        </Field>
        <SecretField label="Key secret" name="razorpay-secret" {...secrets.props('razorpayKeySecret', saved.razorpayKeySecret)} />
        <Field label="Webhook URL" wide hint="Add this in Razorpay → Webhooks with the events payment.captured and payment_link.paid.">
          <div className="aw-secret"><input readOnly value={webhook} onFocus={event => event.target.select()} /><Copy value={webhook} /></div>
        </Field>
        <SecretField label="Webhook secret" name="razorpay-webhook" {...secrets.props('razorpayWebhookSecret', saved.razorpayWebhookSecret)} hint="The secret you typed when creating the webhook." />
        <Field label="Currency"><input value="INR — Indian rupee" readOnly /></Field>
        <div className="aw-field aw-field-wide aw-toggle-row">
          <span><strong>Offline payments</strong><small>Let admins record cash, UPI or bank transfers and activate invitations by hand.</small></span>
          <Switch checked={Boolean(values.offlineEnabled)} label="Allow offline payments" onChange={value => set('offlineEnabled', value)} />
        </div>
        <Actions>
          <Button variant="primary" type="submit" disabled={busy}>Save payment settings</Button>
          <Button icon={<ShieldCheck size={16} />} disabled={busy || status.razorpay === 'off'} onClick={() => run(() => api('/admin/settings/payments/test', 'POST'), 'Razorpay accepted the keys.')}>Test connection</Button>
        </Actions>
      </form>
    </Card>
    <Card title="Checklist" className="aw-help">
      <ul className="aw-checklist">
        <li data-done={status.razorpay !== 'off'}>Key ID and key secret saved</li>
        <li data-done={status.webhook}>Webhook secret saved</li>
        <li data-done={status.razorpay !== 'off' && !keyId.startsWith('rzp_test_')}>Using live keys</li>
        <li data-done={status.offline}>Offline payments allowed</li>
      </ul>
      <p className="aw-muted">Test keys accept Razorpay’s test cards only. Switch to live keys when you are ready to take real payments.</p>
    </Card>
  </div>
}

function SignIn({ values: initial, source, busy, save }: { values: Values; source: Source; busy: boolean; save: Save }) {
  const { values, set, input } = useForm(initial)
  const secrets = useSecrets(['googleClientSecret'])
  const saved = initial.secrets || {}
  const [origin, setOrigin] = useState('')
  useEffect(() => setOrigin(window.location.origin), [])
  const redirect = origin + '/api/auth/google/callback'
  return <div className="aw-settings-split">
    <Card title="Customer sign-in" description="Control who can create accounts and which sign-in methods are offered.">
      <form className="aw-form aw-form-grid" onSubmit={event => { event.preventDefault(); void save('signin', { ...values, ...secrets.values() }, secrets.clear) }}>
        <div className="aw-field aw-field-wide aw-toggle-row">
          <span><strong>Allow new sign-ups</strong><small>When off, only existing customers can sign in. Admins can still add customers.</small></span>
          <Switch checked={Boolean(values.registrationOpen)} label="Allow new sign-ups" onChange={value => set('registrationOpen', value)} />
        </div>
        <div className="aw-field aw-field-wide aw-toggle-row">
          <span><strong>Email and password</strong><small>Always on. Activation and password reset emails use your SMTP settings.</small></span>
          <Badge tone="green">On</Badge>
        </div>
        <div className="aw-field aw-field-wide aw-toggle-row">
          <span><strong>Continue with Google</strong><small>{source === 'environment' ? 'Currently using the server’s Google keys.' : 'Shows a Google button on the sign-in page.'}</small></span>
          <Switch checked={Boolean(values.googleEnabled)} label="Offer Google sign-in" onChange={value => set('googleEnabled', value)} />
        </div>
        <Field label="Google client ID" wide><input maxLength={190} autoComplete="off" {...input('googleClientId')} placeholder="xxxxxxxx.apps.googleusercontent.com" required={Boolean(values.googleEnabled)} /></Field>
        <SecretField label="Google client secret" name="google-secret" {...secrets.props('googleClientSecret', saved.googleClientSecret)} />
        <Field label="Authorised redirect URI" hint="Add this in Google Cloud Console → Credentials → your OAuth client.">
          <div className="aw-secret"><input readOnly value={redirect} onFocus={event => event.target.select()} /><Copy value={redirect} /></div>
        </Field>
        <Actions><Button variant="primary" type="submit" disabled={busy}>Save sign-in settings</Button></Actions>
      </form>
    </Card>
    <Card title="Google setup" className="aw-help">
      <ol>
        <li>Open Google Cloud Console → APIs & Services → Credentials.</li>
        <li>Create an OAuth client ID of type “Web application”.</li>
        <li>Paste the redirect URI shown here.</li>
        <li>Copy the client ID and secret into this form and save.</li>
      </ol>
    </Card>
  </div>
}
