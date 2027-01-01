'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Download, ExternalLink, Link2, Music2, Pause, Pencil, Play, Plus, Send, Settings as SettingsIcon, UserPlus } from 'lucide-react'
import { api } from '../../lib/client'
import { money } from '../../lib/data'
import type { AdminData, AdminInvitation, AdminOrder, Run } from './types'
import { Badge, Button, Card, Chips, Copy, Drawer, Empty, Field, PageHeader, SearchBox, Stats, StatusBadge, Switch, Toolbar, downloadCsv, formatDate, initials, usePages } from './ui'

const matches = (query: string, ...values: (string | null | undefined)[]) => !query || values.some(value => value?.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
const methodName = (method: string) => ({ ONLINE: 'Razorpay checkout', LINK: 'Payment link', OFFLINE: 'Offline' }[method] || method)
const orderNumber = (id: string) => '#' + id.slice(0, 8).toUpperCase()

function Person({ name, detail }: { name: string; detail?: string }) {
  return <div className="aw-person"><span className="aw-avatar">{initials(name)}</span><span><strong>{name}</strong>{detail && <small>{detail}</small>}</span></div>
}

/* ---------- Customers ---------- */

export function CustomersPage({ data, run, busy, startAdd }: { data: AdminData; run: Run; busy: boolean; startAdd?: boolean }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'all' | 'verified' | 'pending' | 'google'>('all')
  const [adding, setAdding] = useState(Boolean(startAdd))
  const users = data.users
  const rows = users.filter(user => matches(query, user.name, user.email) && (filter === 'all' || (filter === 'verified' ? user.verifiedAt : filter === 'pending' ? !user.verifiedAt : user.googleId)))
  const { rows: page, pager } = usePages(rows)
  const verified = users.filter(user => user.verifiedAt).length
  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    if (await run(() => api('/admin/customers', 'POST', fields), 'Customer saved.')) setAdding(false)
  }
  return <>
    <PageHeader title="Customers" description="Everyone with an InviteIdeas account. Create invitations for them or send sign-in emails."
      actions={<>
        <Button icon={<Download size={16} />} onClick={() => downloadCsv('customers.csv', [['Name', 'Email', 'Verified', 'Sign-in', 'Invitations', 'Joined'], ...rows.map(user => [user.name, user.email, user.verifiedAt ? 'Yes' : 'No', user.googleId ? 'Google' : 'Email', user._count?.invitations ?? 0, formatDate(user.createdAt)])])}>Export</Button>
        <Button variant="primary" icon={<UserPlus size={16} />} onClick={() => setAdding(true)}>Add customer</Button>
      </>} />
    <Stats items={[
      { label: 'Total customers', value: users.length },
      { label: 'Verified', value: verified, tone: 'green' },
      { label: 'Awaiting verification', value: users.length - verified, tone: 'amber' },
      { label: 'With an invitation', value: users.filter(user => user._count?.invitations).length, tone: 'blue' },
    ]} />
    <Card>
      <Toolbar>
        <SearchBox value={query} onChange={setQuery} placeholder="Search by name or email" />
        <Chips label="Filter customers" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All', count: users.length }, { value: 'verified', label: 'Verified', count: verified }, { value: 'pending', label: 'Unverified', count: users.length - verified }, { value: 'google', label: 'Google' }]} />
      </Toolbar>
      {page.length ? <div className="aw-table-scroll"><table className="aw-table">
        <thead><tr><th>Customer</th><th>Sign-in</th><th>Status</th><th>Invitations</th><th>Joined</th><th aria-label="Actions" /></tr></thead>
        <tbody>{page.map(user => <tr key={user.id} id={'aw-item-' + user.id}>
          <td><Person name={user.name} detail={user.email} /></td>
          <td>{user.googleId ? <Badge tone="blue">Google</Badge> : <Badge>Email</Badge>}</td>
          <td>{user.verifiedAt ? <Badge tone="green">Verified</Badge> : <Badge tone="amber">Unverified</Badge>}</td>
          <td>{user._count?.invitations ?? 0}</td>
          <td>{formatDate(user.createdAt)}</td>
          <td><div className="aw-row-actions">
            <Link className="aw-btn aw-btn-secondary aw-btn-sm" href={'/editor/new?owner=' + user.id}><Plus size={15} />Invitation</Link>
            <Button size="sm" variant="ghost" icon={<Send size={15} />} disabled={busy} onClick={() => run(() => api('/admin/customers/' + user.id + '/activation', 'POST'), 'Email sent to ' + user.email + '.')}>{user.verifiedAt ? 'Sign-in email' : 'Activation email'}</Button>
          </div></td>
        </tr>)}</tbody>
      </table></div> : <Empty title={users.length ? 'No customers match' : 'No customers yet'} text={users.length ? 'Try a different search or filter.' : 'Customers appear here when they register or when you add them.'} />}
      {pager}
    </Card>
    <Drawer open={adding} title="Add customer" description="Creates an account you can build an invitation for. Send an activation email afterwards so they can sign in." onClose={() => setAdding(false)}
      footer={<><Button onClick={() => setAdding(false)}>Cancel</Button><Button variant="primary" type="submit" form="aw-add-customer" disabled={busy}>Save customer</Button></>}>
      <form id="aw-add-customer" className="aw-form" onSubmit={add}>
        <Field label="Full name"><input name="name" required maxLength={180} autoComplete="off" /></Field>
        <Field label="Email address"><input name="email" type="email" required maxLength={190} autoComplete="off" /></Field>
      </form>
    </Drawer>
  </>
}

/* ---------- Invitations ---------- */

const invitationStates = ['ACTIVE', 'DRAFT', 'PAYMENT_PENDING', 'LOCKED', 'ARCHIVED'] as const
export function InvitationsPage({ data, run, busy }: { data: AdminData; run: Run; busy: boolean }) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<'all' | typeof invitationStates[number]>('all')
  const [source, setSource] = useState<'all' | 'SELF' | 'ADMIN'>('all')
  const [offline, setOffline] = useState<AdminInvitation>()
  const list = data.invitations
  const rows = list.filter(item => (status === 'all' || item.status === status) && (source === 'all' || item.source === source) && matches(query, item.title, item.names, item.owner.name, item.owner.email, item.templateVersion?.template.name))
  const { rows: page, pager } = usePages(rows)
  const count = (state: string) => list.filter(item => item.status === state).length
  async function record(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!offline) return
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    if (await run(() => api('/admin/invitations/' + offline.id + '/offline-payment', 'POST', fields), 'Payment recorded. The invitation is now live.')) setOffline(undefined)
  }
  return <>
    <PageHeader title="Invitations" description="Every invitation on the platform, with its customer, template, payment and event date." />
    <Stats items={[
      { label: 'Live', value: count('ACTIVE'), tone: 'green' }, { label: 'Drafts', value: count('DRAFT'), tone: 'amber' },
      { label: 'Awaiting payment', value: count('PAYMENT_PENDING'), tone: 'blue' }, { label: 'Event finished', value: count('LOCKED') + count('ARCHIVED') },
    ]} />
    <Card>
      <Toolbar>
        <SearchBox value={query} onChange={setQuery} placeholder="Search title, couple, customer or template" />
        <Chips label="Status" value={status} onChange={setStatus} options={[{ value: 'all', label: 'All', count: list.length }, ...invitationStates.map(state => ({ value: state, label: { ACTIVE: 'Live', DRAFT: 'Draft', PAYMENT_PENDING: 'Awaiting payment', LOCKED: 'Locked', ARCHIVED: 'Archived' }[state], count: count(state) }))]} />
        <select className="aw-select" aria-label="Created by" value={source} onChange={event => setSource(event.target.value as typeof source)}>
          <option value="all">Created by anyone</option><option value="SELF">Created by customer</option><option value="ADMIN">Created by admin</option>
        </select>
      </Toolbar>
      {page.length ? <div className="aw-table-scroll"><table className="aw-table">
        <thead><tr><th>Invitation</th><th>Customer</th><th>Status</th><th>Payment</th><th>Final event</th><th aria-label="Actions" /></tr></thead>
        <tbody>{page.map(item => <tr key={item.id} id={'aw-item-' + item.id}>
          <td><div className="aw-person">{item.templateVersion && <Image src={item.templateVersion.template.image} alt="" width={44} height={34} unoptimized />}<span><strong>{item.title}</strong><small>{item.templateVersion?.template.name}{item.source === 'ADMIN' && ' · by admin'}</small></span></div></td>
          <td><Person name={item.owner.name} detail={item.owner.email} /></td>
          <td><StatusBadge status={item.status} /></td>
          <td>{item.order ? <span className="aw-stack"><strong>{money(item.order.amount)}</strong><small>{methodName(item.order.method)} · <StatusBadge status={item.order.status} /></small></span> : <span className="aw-muted">—</span>}</td>
          <td>{formatDate(item.finalEventAt)}</td>
          <td><div className="aw-row-actions">
            {item.slug && <a className="aw-btn aw-btn-ghost aw-btn-sm" href={'/invite/' + item.slug} target="_blank" rel="noreferrer"><ExternalLink size={15} />Open</a>}
            {['DRAFT', 'ACTIVE'].includes(item.status) && <Link className="aw-btn aw-btn-secondary aw-btn-sm" href={'/editor/new?edit=' + item.id}><Pencil size={15} />Edit</Link>}
            {item.source === 'ADMIN' && ['DRAFT', 'PAYMENT_PENDING'].includes(item.status) && <Button size="sm" icon={<Link2 size={15} />} disabled={busy} onClick={() => run(() => api('/admin/invitations/' + item.id + '/payment-link', 'POST'), 'Payment link created. Find it under Payment Links.')}>Payment link</Button>}
            {item.source === 'ADMIN' && item.status === 'DRAFT' && <Button size="sm" variant="ghost" onClick={() => setOffline(item)}>Record payment</Button>}
            {item.status === 'LOCKED' && <Button size="sm" variant="ghost" disabled={busy} onClick={() => run(() => api('/admin/invitations/' + item.id + '/archive', 'POST'), 'Invitation archived.')}>Archive</Button>}
          </div></td>
        </tr>)}</tbody>
      </table></div> : <Empty title={list.length ? 'No invitations match' : 'No invitations yet'} text={list.length ? 'Try another status or search.' : 'Invitations appear here as soon as a customer starts one.'} />}
      {pager}
    </Card>
    <Drawer open={Boolean(offline)} title="Record an offline payment" description={offline ? `For “${offline.title}”. The invitation goes live as soon as you save.` : ''} onClose={() => setOffline(undefined)}
      footer={<><Button onClick={() => setOffline(undefined)}>Cancel</Button><Button variant="primary" type="submit" form="aw-offline" disabled={busy}>Verify payment</Button></>}>
      <form id="aw-offline" className="aw-form" onSubmit={record}>
        <Field label="Payment method"><select name="type">{['Cash', 'UPI', 'Bank transfer', 'Other'].map(type => <option key={type}>{type}</option>)}</select></Field>
        <Field label="Reference" hint="UPI transaction ID, receipt number or bank reference."><input name="reference" required maxLength={150} /></Field>
        <Field label="Notes (optional)"><textarea name="notes" rows={3} maxLength={4000} /></Field>
      </form>
    </Drawer>
  </>
}

/* ---------- Orders and payments ---------- */

export function OrderTable({ orders, compact }: { orders: AdminOrder[]; compact?: boolean }) {
  if (!orders.length) return <Empty title="No orders yet" text="Orders appear here when customers check out or you record a payment." />
  return <div className="aw-table-scroll"><table className="aw-table">
    <thead><tr><th>Order</th><th>Customer</th>{!compact && <th>Invitation</th>}<th>Amount</th><th>Method</th><th>Status</th><th>Date</th></tr></thead>
    <tbody>{orders.map(item => {
      const { owner, templateVersion, title } = item.invitation
      return <tr key={item.id} id={'aw-item-' + item.id}>
        <td title={item.id}><strong>{orderNumber(item.id)}</strong></td>
        <td><Person name={owner.name} detail={compact ? undefined : owner.email} /></td>
        {!compact && <td><div className="aw-person"><Image src={templateVersion.template.image} alt="" width={44} height={34} unoptimized /><span><strong>{title}</strong><small>{templateVersion.template.category.name}</small></span></div></td>}
        <td><span className="aw-stack"><strong>{money(item.amount)}</strong>{item.couponCode && <small>{item.couponCode} · −{money(item.discount || 0)}</small>}</span></td>
        <td>{item.paymentLinkUrl ? <a href={item.paymentLinkUrl} target="_blank" rel="noreferrer">Payment link</a> : methodName(item.method)}</td>
        <td><StatusBadge status={item.status} /></td>
        <td>{formatDate(item.paidAt || item.createdAt, true)}</td>
      </tr>
    })}</tbody>
  </table></div>
}

function exportOrders(name: string, orders: AdminOrder[]) {
  downloadCsv(name, [['Order', 'Customer', 'Email', 'Invitation', 'Amount (INR)', 'Coupon', 'Method', 'Status', 'Created', 'Paid'],
    ...orders.map(order => [order.id, order.invitation.owner.name, order.invitation.owner.email, order.invitation.title, order.amount / 100, order.couponCode || '', methodName(order.method), order.status, formatDate(order.createdAt, true), formatDate(order.paidAt, true)])])
}

export function OrdersPage({ data }: { data: AdminData }) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<'all' | 'SUCCESS' | 'PENDING' | 'FAILED'>('all')
  const [method, setMethod] = useState('all')
  const orders = data.orders
  const rows = orders.filter(order => (status === 'all' || order.status === status) && (method === 'all' || order.method === method) && matches(query, order.id, order.invitation.title, order.invitation.owner.name, order.invitation.owner.email, order.couponCode))
  const { rows: page, pager } = usePages(rows)
  const paid = orders.filter(order => order.status === 'SUCCESS')
  return <>
    <PageHeader title="Orders" description="Every checkout, payment link and offline payment." actions={<Button icon={<Download size={16} />} onClick={() => exportOrders('orders.csv', rows)}>Export CSV</Button>} />
    <Stats items={[
      { label: 'Collected', value: money(paid.reduce((sum, order) => sum + order.amount, 0)), tone: 'green', hint: paid.length + ' paid orders' },
      { label: 'Pending', value: orders.filter(order => order.status === 'PENDING').length, tone: 'amber' },
      { label: 'Failed', value: orders.filter(order => order.status === 'FAILED').length, tone: 'red' },
      { label: 'Discounts given', value: money(orders.reduce((sum, order) => sum + (order.status === 'SUCCESS' ? order.discount || 0 : 0), 0)), tone: 'blue' },
    ]} />
    <Card>
      <Toolbar>
        <SearchBox value={query} onChange={setQuery} placeholder="Search order, customer, invitation or coupon" />
        <Chips label="Status" value={status} onChange={setStatus} options={[{ value: 'all', label: 'All' }, { value: 'SUCCESS', label: 'Paid' }, { value: 'PENDING', label: 'Pending' }, { value: 'FAILED', label: 'Failed' }]} />
        <select className="aw-select" aria-label="Payment method" value={method} onChange={event => setMethod(event.target.value)}>
          <option value="all">All methods</option><option value="ONLINE">Razorpay checkout</option><option value="LINK">Payment link</option><option value="OFFLINE">Offline</option>
        </select>
      </Toolbar>
      <OrderTable orders={page} />
      {pager}
    </Card>
  </>
}

type GatewayStatus = { razorpay: string; webhook: boolean; offline: boolean }
function useGatewayStatus() {
  const [status, setStatus] = useState<GatewayStatus>()
  useEffect(() => { api<{ status: GatewayStatus }>('/admin/settings').then(value => setStatus(value.status)).catch(() => undefined) }, [])
  return status
}

export function PaymentsPage({ data, openSettings }: { data: AdminData; openSettings: () => void }) {
  const status = useGatewayStatus()
  const paid = data.orders.filter(order => order.status === 'SUCCESS')
  const by = (method: string) => paid.filter(order => order.method === method).reduce((sum, order) => sum + order.amount, 0)
  const { rows, pager } = usePages(paid)
  return <>
    <PageHeader title="Payments" description="Money received, by payment method, and the state of your payment gateway."
      actions={<Button icon={<SettingsIcon size={16} />} onClick={openSettings}>Payment settings</Button>} />
    <div className="aw-gateway">
      <Card title="Razorpay" description="Online checkout and payment links.">
        <p className="aw-gateway-state">{status ? status.razorpay === 'off' ? <Badge tone="red">Not connected</Badge> : <Badge tone="green">Connected · {status.razorpay === 'dashboard' ? 'keys saved in Settings' : 'server keys'}</Badge> : <Badge>Checking…</Badge>}
          {status && status.razorpay !== 'off' && (status.webhook ? <Badge tone="green">Webhook secret set</Badge> : <Badge tone="amber">No webhook secret</Badge>)}</p>
      </Card>
      <Card title="Offline payments" description="Cash, UPI or bank transfers you verify yourself.">
        <p className="aw-gateway-state">{status ? status.offline ? <Badge tone="green">Allowed</Badge> : <Badge tone="grey">Switched off</Badge> : <Badge>Checking…</Badge>}</p>
      </Card>
    </div>
    <Stats items={[
      { label: 'Razorpay checkout', value: money(by('ONLINE')), tone: 'plum' }, { label: 'Payment links', value: money(by('LINK')), tone: 'blue' },
      { label: 'Offline', value: money(by('OFFLINE')), tone: 'amber' }, { label: 'Total received', value: money(paid.reduce((sum, order) => sum + order.amount, 0)), tone: 'green' },
    ]} />
    <Card title="Received payments" actions={<Button size="sm" icon={<Download size={15} />} onClick={() => exportOrders('payments.csv', paid)}>Export</Button>}>
      <OrderTable orders={rows} />
      {pager}
    </Card>
  </>
}

export function PaymentLinksPage({ data, run, busy }: { data: AdminData; run: Run; busy: boolean }) {
  const drafts = data.invitations.filter(item => item.source === 'ADMIN' && ['DRAFT', 'PAYMENT_PENDING'].includes(item.status))
  const links = data.orders.filter(order => order.method === 'LINK')
  return <>
    <PageHeader title="Payment Links" description="Send customers a Razorpay link for invitations you created for them. The invitation goes live automatically once they pay." />
    <Card title="Ready for a payment link" description="Invitations you created for customers that are not paid yet.">
      {drafts.length ? <div className="aw-table-scroll"><table className="aw-table">
        <thead><tr><th>Invitation</th><th>Customer</th><th>Status</th><th aria-label="Actions" /></tr></thead>
        <tbody>{drafts.map(item => <tr key={item.id}>
          <td><strong>{item.title}</strong></td><td><Person name={item.owner.name} detail={item.owner.email} /></td><td><StatusBadge status={item.status} /></td>
          <td><div className="aw-row-actions"><Button size="sm" variant="primary" icon={<Link2 size={15} />} disabled={busy} onClick={() => run(() => api('/admin/invitations/' + item.id + '/payment-link', 'POST'), 'Payment link ready. Copy it from the list below.')}>Create link</Button></div></td>
        </tr>)}</tbody>
      </table></div> : <Empty title="Nothing waiting" text="Create an invitation for a customer from the Customers page to send them a payment link." />}
    </Card>
    <Card title="Sent links">
      {links.length ? <div className="aw-table-scroll"><table className="aw-table">
        <thead><tr><th>Order</th><th>Customer</th><th>Amount</th><th>Status</th><th>Created</th><th>Link</th></tr></thead>
        <tbody>{links.map(order => <tr key={order.id}>
          <td><strong>{orderNumber(order.id)}</strong><small className="aw-block">{order.invitation.title}</small></td>
          <td><Person name={order.invitation.owner.name} detail={order.invitation.owner.email} /></td>
          <td><strong>{money(order.amount)}</strong></td><td><StatusBadge status={order.status} /></td><td>{formatDate(order.createdAt, true)}</td>
          <td>{order.paymentLinkUrl ? <div className="aw-row-actions"><a className="aw-btn aw-btn-ghost aw-btn-sm" href={order.paymentLinkUrl} target="_blank" rel="noreferrer"><ExternalLink size={15} />Open</a><Copy value={order.paymentLinkUrl} label="Copy link" /></div> : '—'}</td>
        </tr>)}</tbody>
      </table></div> : <Empty title="No payment links yet" />}
    </Card>
  </>
}

/* ---------- Categories ---------- */

type Category = { slug: string; name: string; _count?: { templates: number } }
export function CategoriesPage({ run, busy }: { run: Run; busy: boolean }) {
  const [list, setList] = useState<Category[]>()
  const [editing, setEditing] = useState<Category | 'new'>()
  const [error, setError] = useState('')
  const load = useCallback(() => api<Category[]>('/admin/categories').then(setList).catch(failure => setError(failure.message)), [])
  useEffect(() => { void load() }, [load])
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    if (await run(() => api('/admin/categories', 'POST', fields), 'Category saved.')) { setEditing(undefined); void load() }
  }
  const current = editing === 'new' ? undefined : editing
  return <>
    <PageHeader title="Categories" description="Group templates on the storefront, such as Bengali Wedding or Birthday." actions={<Button variant="primary" icon={<Plus size={16} />} onClick={() => setEditing('new')}>New category</Button>} />
    <Card>
      {error && <p className="aw-alert aw-alert-error">{error}</p>}
      {!list ? <p className="aw-muted">Loading categories…</p> : list.length ? <div className="aw-table-scroll"><table className="aw-table">
        <thead><tr><th>Name</th><th>Slug (web address)</th><th>Templates</th><th aria-label="Actions" /></tr></thead>
        <tbody>{list.map(item => <tr key={item.slug}><td><strong>{item.name}</strong></td><td><code>{item.slug}</code></td><td>{item._count?.templates ?? 0}</td>
          <td><div className="aw-row-actions"><a className="aw-btn aw-btn-ghost aw-btn-sm" href={'/templates/' + item.slug} target="_blank" rel="noreferrer"><ExternalLink size={15} />View</a><Button size="sm" icon={<Pencil size={15} />} onClick={() => setEditing(item)}>Rename</Button></div></td></tr>)}</tbody>
      </table></div> : <Empty title="No categories yet" />}
    </Card>
    <Drawer open={Boolean(editing)} title={current ? 'Rename category' : 'New category'} onClose={() => setEditing(undefined)}
      footer={<><Button onClick={() => setEditing(undefined)}>Cancel</Button><Button variant="primary" type="submit" form="aw-category" disabled={busy}>Save category</Button></>}>
      <form id="aw-category" className="aw-form" onSubmit={save} key={current?.slug || 'new'}>
        <Field label="Name"><input name="name" required maxLength={180} defaultValue={current?.name} /></Field>
        <Field label="Slug" hint={current ? 'The slug cannot change, because links already use it.' : 'Lowercase words joined with hyphens, for example bengali-wedding.'}>
          <input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={current?.slug} readOnly={Boolean(current)} /></Field>
      </form>
    </Drawer>
  </>
}

/* ---------- Music ---------- */

type Track = { id: string; name: string; artist: string; license: string; file: string; active: boolean; _count?: { invitations: number } }
export function MusicPage({ run, busy, startAdd }: { run: Run; busy: boolean; startAdd?: boolean }) {
  const [list, setList] = useState<Track[]>()
  const [editing, setEditing] = useState<Track | 'new' | undefined>(startAdd ? 'new' : undefined)
  const [playing, setPlaying] = useState('')
  const [error, setError] = useState('')
  const player = useRef<HTMLAudioElement>(null)
  const load = useCallback(() => api<Track[]>('/admin/music').then(setList).catch(failure => setError(failure.message)), [])
  useEffect(() => { void load() }, [load])
  function listen(track: Track) {
    const audio = player.current
    if (!audio) return
    if (playing === track.id) { audio.pause(); setPlaying(''); return }
    audio.src = track.file
    void audio.play().then(() => setPlaying(track.id)).catch(() => { setPlaying(''); setError('That audio file could not be played. Check the link.') })
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    const current = editing === 'new' ? undefined : editing
    const ok = await run(() => current ? api('/admin/music/' + current.id, 'PATCH', fields) : api('/admin/music', 'POST', fields), current ? 'Song updated.' : 'Song added to the library.')
    if (ok) { setEditing(undefined); void load() }
  }
  async function toggle(track: Track, active: boolean) {
    if (await run(() => api('/admin/music/' + track.id, 'PATCH', { active }), active ? 'Song is available to customers.' : 'Song hidden from customers.')) void load()
  }
  const current = editing === 'new' ? undefined : editing
  return <>
    <PageHeader title="Music Library" description="Songs customers can pick for their invitations. Only add music you have the rights to use." actions={<Button variant="primary" icon={<Plus size={16} />} onClick={() => setEditing('new')}>Add song</Button>} />
    <audio ref={player} onEnded={() => setPlaying('')} onPause={() => setPlaying('')} />
    <Card>
      {error && <p className="aw-alert aw-alert-error">{error}</p>}
      {!list ? <p className="aw-muted">Loading songs…</p> : list.length ? <div className="aw-table-scroll"><table className="aw-table">
        <thead><tr><th aria-label="Play" /><th>Song</th><th>Licence</th><th>Used by</th><th>Available</th><th aria-label="Actions" /></tr></thead>
        <tbody>{list.map(track => <tr key={track.id}>
          <td><Button size="sm" variant="ghost" icon={playing === track.id ? <Pause size={16} /> : <Play size={16} />} onClick={() => listen(track)} aria-label={(playing === track.id ? 'Pause ' : 'Play ') + track.name} /></td>
          <td><span className="aw-stack"><strong>{track.name}</strong><small>{track.artist}</small></span></td>
          <td className="aw-muted">{track.license}</td>
          <td>{track._count?.invitations ?? 0} invitations</td>
          <td><Switch checked={track.active} label={'Available: ' + track.name} disabled={busy} onChange={value => toggle(track, value)} /></td>
          <td><div className="aw-row-actions"><Button size="sm" icon={<Pencil size={15} />} onClick={() => setEditing(track)}>Edit</Button></div></td>
        </tr>)}</tbody>
      </table></div> : <Empty title="The library is empty" text="Add a song so customers can choose background music for their invitation." action={<Button variant="primary" icon={<Music2 size={16} />} onClick={() => setEditing('new')}>Add the first song</Button>} />}
    </Card>
    <Drawer open={Boolean(editing)} title={current ? 'Edit song' : 'Add song'} description="The audio file must be a public https link, for example an MP3 uploaded to your hosting." onClose={() => setEditing(undefined)}
      footer={<><Button onClick={() => setEditing(undefined)}>Cancel</Button><Button variant="primary" type="submit" form="aw-song" disabled={busy}>{current ? 'Save changes' : 'Add song'}</Button></>}>
      <form id="aw-song" className="aw-form" onSubmit={save} key={current?.id || 'new'}>
        <Field label="Song name"><input name="name" required maxLength={180} defaultValue={current?.name} /></Field>
        <Field label="Artist"><input name="artist" required maxLength={180} defaultValue={current?.artist} /></Field>
        <Field label="Licence reference" hint="Where the right to use it comes from, for example a licence number or “Royalty-free, Pixabay”."><input name="license" required maxLength={180} defaultValue={current?.license} /></Field>
        <Field label="Audio file link (https)"><input name="file" type="url" required pattern="https://.*" maxLength={190} defaultValue={current?.file} placeholder="https://…/song.mp3" /></Field>
      </form>
    </Drawer>
  </>
}

/* ---------- Activity ---------- */

const actionGroups: [RegExp, string, 'green' | 'blue' | 'amber' | 'violet' | 'plum' | 'grey'][] = [
  [/PAYMENT|ORDER|COUPON/, 'Sales', 'green'], [/TEMPLATE|CATEGORY|MUSIC/, 'Catalog', 'blue'], [/CUSTOMER|INVITATION/, 'Customers', 'amber'],
  [/SETTINGS/, 'Settings', 'violet'], [/SITE_COPY|BLOG/, 'Website', 'plum'],
]
const groupOf = (action: string) => actionGroups.find(([test]) => test.test(action)) || [/./, 'Other', 'grey'] as const
export function ActivityPage({ data }: { data: AdminData }) {
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState('all')
  const rows = useMemo(() => data.logs.filter(log => (group === 'all' || groupOf(log.action)[1] === group) && matches(query, log.action.replaceAll('_', ' '), log.actor.name, log.targetId)), [data.logs, group, query])
  const { rows: page, pager } = usePages(rows, 30)
  return <>
    <PageHeader title="Activity Logs" description="A record of changes made by admins: who did what, and when." />
    <Card>
      <Toolbar>
        <SearchBox value={query} onChange={setQuery} placeholder="Search action, person or record" />
        <Chips label="Area" value={group} onChange={setGroup} options={[{ value: 'all', label: 'All' }, ...['Sales', 'Catalog', 'Customers', 'Settings', 'Website'].map(value => ({ value, label: value }))]} />
      </Toolbar>
      {page.length ? <div className="aw-table-scroll"><table className="aw-table">
        <thead><tr><th>When</th><th>Who</th><th>Area</th><th>What happened</th><th>Record</th></tr></thead>
        <tbody>{page.map(log => { const [, label, tone] = groupOf(log.action); return <tr key={log.id}>
          <td className="aw-nowrap">{formatDate(log.createdAt, true)}</td><td><Person name={log.actor.name} /></td><td><Badge tone={tone}>{label}</Badge></td>
          <td>{log.action.replaceAll('_', ' ').toLowerCase().replace(/^./, letter => letter.toUpperCase())}</td><td><code className="aw-muted">{log.targetId?.slice(0, 24) || '—'}</code></td>
        </tr> })}</tbody>
      </table></div> : <Empty title="No activity recorded" />}
      {pager}
    </Card>
  </>
}

