'use client'
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Download, ExternalLink, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { api } from '../../lib/client'
import { money } from '../../lib/data'
import { defaultCopy, type Article } from '../../lib/content'
import type { Run } from './types'
import { Badge, Button, Card, Chips, Drawer, Empty, Field, PageHeader, SearchBox, Stats, Switch, Tabs, Toolbar, downloadCsv, formatDate, usePages } from './ui'

// Coupons, website content (CMS) and sales reports.

type Coupon = {
  code: string; type: 'PERCENT' | 'FIXED'; value: number; minimumOrder: number; maximumDiscount: number | null
  startsAt: string; endsAt: string; usageLimit: number | null; perUserLimit: number; active: boolean; _count?: { orders: number }
}
const IST = 330 * 60_000
/** ISO time → value for a datetime-local input, in India Standard Time. */
const toLocal = (iso: string) => new Date(new Date(iso).getTime() + IST).toISOString().slice(0, 16)
const fromLocal = (value: string) => value + ':00+05:30'
const couponState = (coupon: Coupon, now = Date.now()) => !coupon.active ? 'off' : Date.parse(coupon.endsAt) < now ? 'expired' : Date.parse(coupon.startsAt) > now ? 'scheduled' : coupon.usageLimit !== null && (coupon._count?.orders || 0) >= coupon.usageLimit ? 'used' : 'live'
const couponBadge = { live: ['Active', 'green'], scheduled: ['Scheduled', 'blue'], expired: ['Expired', 'grey'], off: ['Paused', 'amber'], used: ['Limit reached', 'violet'] } as const
const describe = (coupon: Pick<Coupon, 'type' | 'value'>) => coupon.type === 'PERCENT' ? coupon.value + '% off' : money(coupon.value) + ' off'

export function CouponsPage({ run, busy }: { run: Run; busy: boolean }) {
  const [coupons, setCoupons] = useState<Coupon[]>()
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'all' | keyof typeof couponBadge>('all')
  const [editing, setEditing] = useState<Coupon | 'new'>()
  const load = useCallback(() => api<Coupon[]>('/admin/coupons').then(setCoupons).catch(reason => setError((reason as Error).message)), [])
  useEffect(() => { void load() }, [load])
  const list = coupons || []
  const rows = list.filter(item => (filter === 'all' || couponState(item) === filter) && (!query || item.code.includes(query.toUpperCase())))
  const { rows: page, pager } = usePages(rows, 20)
  const count = (state: keyof typeof couponBadge) => list.filter(item => couponState(item) === state).length
  const saveCoupon = async (coupon: Coupon, message: string) => {
    const data: Coupon = { ...coupon }; delete data._count
    const ok = await run(() => api('/admin/coupons', 'POST', { ...data, startsAt: new Date(data.startsAt).toISOString(), endsAt: new Date(data.endsAt).toISOString() }), message)
    if (ok) await load()
    return ok
  }
  return <>
    <PageHeader title="Coupons" description="Discount codes customers enter at checkout. Times are India Standard Time."
      actions={<>
        <Button icon={<Download size={16} />} onClick={() => downloadCsv('coupons.csv', [['Code', 'Discount', 'Minimum order', 'Starts', 'Ends', 'Used', 'Limit', 'Status'], ...rows.map(item => [item.code, describe(item), item.minimumOrder / 100, formatDate(item.startsAt, true), formatDate(item.endsAt, true), item._count?.orders || 0, item.usageLimit ?? 'Unlimited', couponBadge[couponState(item)][0]])])}>Export</Button>
        <Button variant="primary" icon={<Plus size={16} />} onClick={() => setEditing('new')}>New coupon</Button>
      </>} />
    <Stats items={[{ label: 'All coupons', value: list.length }, { label: 'Active now', value: count('live'), tone: 'green' }, { label: 'Scheduled', value: count('scheduled'), tone: 'blue' }, { label: 'Times used', value: list.reduce((sum, item) => sum + (item._count?.orders || 0), 0), tone: 'amber' }]} />
    {error && <p className="aw-alert aw-alert-error">{error}</p>}
    <Card>
      <Toolbar>
        <SearchBox value={query} onChange={setQuery} placeholder="Search coupon code" />
        <Chips label="Status" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All', count: list.length }, { value: 'live', label: 'Active', count: count('live') }, { value: 'scheduled', label: 'Scheduled', count: count('scheduled') }, { value: 'off', label: 'Paused', count: count('off') }, { value: 'expired', label: 'Expired', count: count('expired') }]} />
      </Toolbar>
      {!coupons ? <p className="aw-muted">Loading coupons…</p> : !page.length ? <Empty title={list.length ? 'No coupons match' : 'No coupons yet'} text={list.length ? 'Try another filter.' : 'Create a code like WEDDING10 to offer a discount.'} action={!list.length && <Button variant="primary" icon={<Plus size={16} />} onClick={() => setEditing('new')}>New coupon</Button>} />
        : <div className="aw-table-scroll"><table className="aw-table">
          <thead><tr><th>Code</th><th>Discount</th><th>Conditions</th><th>Valid</th><th>Used</th><th>Status</th><th>On</th><th aria-label="Actions" /></tr></thead>
          <tbody>{page.map(item => { const [label, tone] = couponBadge[couponState(item)]; return <tr key={item.code}>
            <td><code className="aw-code-chip">{item.code}</code></td>
            <td><strong>{describe(item)}</strong>{item.type === 'PERCENT' && item.maximumDiscount && <small className="aw-block aw-muted">up to {money(item.maximumDiscount)}</small>}</td>
            <td><span className="aw-stack"><small>{item.minimumOrder ? 'Min. order ' + money(item.minimumOrder) : 'Any order'}</small><small>{item.perUserLimit} per customer</small></span></td>
            <td className="aw-nowrap"><span className="aw-stack"><small>{formatDate(item.startsAt, true)}</small><small>to {formatDate(item.endsAt, true)}</small></span></td>
            <td>{item._count?.orders || 0}{item.usageLimit !== null && <span className="aw-muted"> / {item.usageLimit}</span>}</td>
            <td><Badge tone={tone}>{label}</Badge></td>
            <td><Switch checked={item.active} label={(item.active ? 'Pause ' : 'Activate ') + item.code} disabled={busy} onChange={active => void saveCoupon({ ...item, active }, active ? item.code + ' activated.' : item.code + ' paused.')} /></td>
            <td><Button size="sm" icon={<Pencil size={15} />} onClick={() => setEditing(item)}>Edit</Button></td>
          </tr> })}</tbody>
        </table></div>}
      {pager}
    </Card>
    {editing && <CouponDrawer key={editing === 'new' ? 'new' : editing.code} coupon={editing === 'new' ? undefined : editing} busy={busy} onClose={() => setEditing(undefined)} save={saveCoupon} />}
  </>
}

function CouponDrawer({ coupon, busy, onClose, save }: { coupon?: Coupon; busy: boolean; onClose: () => void; save: (coupon: Coupon, message: string) => Promise<boolean> }) {
  const now = new Date()
  const [type, setType] = useState<Coupon['type']>(coupon?.type || 'PERCENT')
  const [error, setError] = useState('')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const number = (name: string) => Number(form.get(name) || 0)
    const value = type === 'PERCENT' ? Math.round(number('value')) : Math.round(number('value') * 100)
    const startsAt = fromLocal(String(form.get('startsAt'))), endsAt = fromLocal(String(form.get('endsAt')))
    if (Date.parse(endsAt) <= Date.parse(startsAt)) return setError('The end time must be after the start time.')
    if (type === 'PERCENT' && (value < 1 || value > 100)) return setError('A percentage must be between 1 and 100.')
    setError('')
    const maximum = number('maximumDiscount'), limit = number('usageLimit')
    const data: Coupon = {
      code: String(form.get('code')).trim().toUpperCase(), type, value, minimumOrder: Math.round(number('minimumOrder') * 100),
      maximumDiscount: type === 'PERCENT' && maximum > 0 ? Math.round(maximum * 100) : null, startsAt, endsAt,
      usageLimit: limit > 0 ? Math.round(limit) : null, perUserLimit: Math.max(1, Math.round(number('perUserLimit'))), active: form.get('active') === 'on',
    }
    if (await save(data, coupon ? 'Coupon updated.' : `Coupon ${data.code} created.`)) onClose()
  }
  return <Drawer open title={coupon ? 'Edit ' + coupon.code : 'New coupon'} description="Amounts are in rupees. Times are India Standard Time." onClose={onClose}
    footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" type="submit" form="aw-coupon" disabled={busy}>{coupon ? 'Save coupon' : 'Create coupon'}</Button></>}>
    <form id="aw-coupon" className="aw-form aw-form-grid" onSubmit={submit}>
      {error && <p className="aw-alert aw-alert-error aw-field-wide">{error}</p>}
      <Field label="Code" wide hint="3–32 letters, numbers, - or _. Customers type this at checkout."><input name="code" required pattern="[A-Za-z0-9_\-]{3,32}" defaultValue={coupon?.code} readOnly={Boolean(coupon)} className="aw-upper" placeholder="WEDDING10" /></Field>
      <Field label="Discount type"><select value={type} onChange={event => setType(event.target.value as Coupon['type'])}><option value="PERCENT">Percentage (%)</option><option value="FIXED">Fixed amount (₹)</option></select></Field>
      <Field label={type === 'PERCENT' ? 'Percentage off' : 'Amount off (₹)'}><input name="value" type="number" required min={type === 'PERCENT' ? 1 : 1} max={type === 'PERCENT' ? 100 : 100000} step={type === 'PERCENT' ? 1 : 0.01} defaultValue={coupon ? (coupon.type === 'PERCENT' ? coupon.value : coupon.value / 100) : 10} /></Field>
      <Field label="Minimum order (₹)" hint="0 for any order."><input name="minimumOrder" type="number" min={0} step={0.01} defaultValue={coupon ? coupon.minimumOrder / 100 : 0} /></Field>
      {type === 'PERCENT' && <Field label="Maximum discount (₹)" hint="Leave empty for no cap."><input name="maximumDiscount" type="number" min={0} step={0.01} defaultValue={coupon?.maximumDiscount ? coupon.maximumDiscount / 100 : ''} /></Field>}
      <Field label="Starts"><input name="startsAt" type="datetime-local" required defaultValue={coupon ? toLocal(coupon.startsAt) : toLocal(now.toISOString())} /></Field>
      <Field label="Ends"><input name="endsAt" type="datetime-local" required defaultValue={coupon ? toLocal(coupon.endsAt) : toLocal(new Date(now.getTime() + 30 * 86_400_000).toISOString())} /></Field>
      <Field label="Total uses" hint="Leave empty for unlimited."><input name="usageLimit" type="number" min={0} max={100000} defaultValue={coupon?.usageLimit ?? ''} /></Field>
      <Field label="Uses per customer"><input name="perUserLimit" type="number" min={1} max={1000} required defaultValue={coupon?.perUserLimit ?? 1} /></Field>
      <label className="aw-check aw-field-wide"><input type="checkbox" name="active" defaultChecked={coupon?.active ?? true} /> Active — customers can use this code between the start and end times</label>
    </form>
  </Drawer>
}

/* ---------------------------------------------------------------- CMS */

type Copy = typeof defaultCopy
type Post = Article & { updatedAt?: string }
export function ContentPage({ run, busy }: { run: Run; busy: boolean }) {
  const [tab, setTab] = useState<'home' | 'faq' | 'seo' | 'blog'>('home')
  const [copy, setCopy] = useState<Copy>()
  const [posts, setPosts] = useState<Post[]>([])
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<Post | 'new'>()
  const load = useCallback(() => Promise.all([api<Partial<Copy>>('/site-copy'), api<Post[]>('/admin/blog')])
    .then(([saved, list]) => { setCopy({ ...defaultCopy, ...saved }); setPosts(list) }).catch(reason => setError((reason as Error).message)), [])
  useEffect(() => { void load() }, [load])
  const set = <K extends keyof Copy>(key: K, value: Copy[K]) => setCopy(current => current && { ...current, [key]: value })
  const text = (key: keyof Copy) => ({ value: String(copy?.[key] ?? ''), onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(key, event.target.value as never) })
  const saveCopy = (event: FormEvent) => { event.preventDefault(); if (copy) void run(() => api('/admin/site-copy', 'POST', copy), 'Website content saved. Pages update within a minute.') }
  const saveBar = <div className="aw-form-actions"><Button variant="primary" type="submit" disabled={busy || !copy}>Save website content</Button><Button onClick={() => setCopy({ ...defaultCopy })} variant="ghost">Reset to defaults</Button></div>

  return <>
    <PageHeader title="Website content" description="Edit the homepage, FAQ, search engine text and blog without touching code."
      actions={<><a className="aw-btn aw-btn-secondary" href="/" target="_blank" rel="noreferrer"><ExternalLink size={16} />View site</a>{tab === 'blog' && <Button variant="primary" icon={<Plus size={16} />} onClick={() => setEditing('new')}>New article</Button>}</>} />
    {error && <p className="aw-alert aw-alert-error">{error}</p>}
    <Tabs value={tab} onChange={setTab} tabs={[{ value: 'home', label: 'Homepage' }, { value: 'faq', label: 'FAQ & reviews' }, { value: 'seo', label: 'SEO' }, { value: 'blog', label: `Blog (${posts.length})` }]} />
    {!copy ? !error && <Card><p className="aw-muted">Loading content…</p></Card> : <>
      {tab === 'home' && <Card title="Homepage" description="The first thing visitors see."><form className="aw-form aw-form-grid" onSubmit={saveCopy}>
        <Field label="Small heading above the title" wide><input required maxLength={180} {...text('heroEyebrow')} /></Field>
        <Field label="Title"><input required maxLength={180} {...text('heroTitle')} /></Field>
        <Field label="Subtitle"><input required maxLength={180} {...text('heroSubtitle')} /></Field>
        <Field label="Introduction" wide hint={`${copy.heroDescription.length}/400`}><textarea required rows={3} maxLength={400} {...text('heroDescription')} /></Field>
        <Field label="About us" wide hint="Shown on the About page."><textarea rows={5} maxLength={5000} {...text('about')} /></Field>
        <Field label="Footer text" wide><textarea required rows={2} maxLength={400} {...text('footerDescription')} /></Field>
        <Field label="Public contact email"><input type="email" maxLength={190} {...text('contactEmail')} /></Field>
        {saveBar}
      </form></Card>}
      {tab === 'faq' && <form className="aw-stack-lg" onSubmit={saveCopy}>
        <Card title="Frequently asked questions" actions={<Button size="sm" icon={<Plus size={15} />} disabled={copy.questions.length >= 20} onClick={() => set('questions', [...copy.questions, { question: '', answer: '' }])}>Add question</Button>}>
          {!copy.questions.length && <Empty title="No questions" text="Add common questions customers ask." />}
          <div className="aw-repeat">{copy.questions.map((item, index) => <div key={index} className="aw-repeat-item">
            <Field label={'Question ' + (index + 1)}><input required maxLength={180} value={item.question} onChange={event => set('questions', copy.questions.map((row, i) => i === index ? { ...row, question: event.target.value } : row))} /></Field>
            <Field label="Answer"><textarea required rows={2} maxLength={500} value={item.answer} onChange={event => set('questions', copy.questions.map((row, i) => i === index ? { ...row, answer: event.target.value } : row))} /></Field>
            <Button size="sm" variant="ghost" icon={<Trash2 size={15} />} aria-label={'Remove question ' + (index + 1)} onClick={() => set('questions', copy.questions.filter((_, i) => i !== index))} />
          </div>)}</div>
        </Card>
        <Card title="Customer reviews" actions={<Button size="sm" icon={<Plus size={15} />} disabled={copy.testimonials.length >= 12} onClick={() => set('testimonials', [...copy.testimonials, { name: '', quote: '' }])}>Add review</Button>}>
          {!copy.testimonials.length && <Empty title="No reviews" text="Add quotes from happy customers." />}
          <div className="aw-repeat">{copy.testimonials.map((item, index) => <div key={index} className="aw-repeat-item">
            <Field label="Customer name"><input required maxLength={180} value={item.name} onChange={event => set('testimonials', copy.testimonials.map((row, i) => i === index ? { ...row, name: event.target.value } : row))} /></Field>
            <Field label="Review"><textarea required rows={2} maxLength={500} value={item.quote} onChange={event => set('testimonials', copy.testimonials.map((row, i) => i === index ? { ...row, quote: event.target.value } : row))} /></Field>
            <Button size="sm" variant="ghost" icon={<Trash2 size={15} />} aria-label={'Remove review ' + (index + 1)} onClick={() => set('testimonials', copy.testimonials.filter((_, i) => i !== index))} />
          </div>)}</div>
        </Card>
        <Card>{saveBar}</Card>
      </form>}
      {tab === 'seo' && <Card title="Search engines" description="How the site appears on Google and when shared."><form className="aw-form aw-form-grid" onSubmit={saveCopy}>
        <Field label="Page title" wide hint={`${copy.seoTitle.length}/60 recommended`}><input required maxLength={180} {...text('seoTitle')} /></Field>
        <Field label="Description" wide hint={`${copy.seoDescription.length}/160 recommended, 200 max`}><textarea required rows={3} maxLength={200} {...text('seoDescription')} /></Field>
        <div className="aw-serp aw-field-wide"><span>inviteideas › …</span><strong>{copy.seoTitle}</strong><p>{copy.seoDescription}</p></div>
        {saveBar}
      </form></Card>}
      {tab === 'blog' && <BlogTable posts={posts} onEdit={setEditing} onNew={() => setEditing('new')} />}
    </>}
    {editing && <ArticleDrawer key={editing === 'new' ? 'new' : editing.slug} post={editing === 'new' ? undefined : editing} busy={busy} onClose={() => setEditing(undefined)}
      save={async data => { const ok = await run(() => api('/admin/blog', 'POST', data), data.published ? 'Article published.' : 'Draft saved.'); if (ok) { setPosts(await api<Post[]>('/admin/blog')); setEditing(undefined) } }} />}
  </>
}

function BlogTable({ posts, onEdit, onNew }: { posts: Post[]; onEdit: (post: Post) => void; onNew: () => void }) {
  const [query, setQuery] = useState('')
  const rows = posts.filter(post => !query || (post.title + post.slug + post.category).toLowerCase().includes(query.toLowerCase()))
  const { rows: page, pager } = usePages(rows, 20)
  return <Card>
    <Toolbar><SearchBox value={query} onChange={setQuery} placeholder="Search articles" /></Toolbar>
    {!page.length ? <Empty title="No articles yet" text="Write guides and ideas to bring visitors from Google." action={<Button variant="primary" icon={<Plus size={16} />} onClick={onNew}>New article</Button>} />
      : <div className="aw-table-scroll"><table className="aw-table">
        <thead><tr><th>Article</th><th>Category</th><th>Status</th><th>Updated</th><th aria-label="Actions" /></tr></thead>
        <tbody>{page.map(post => <tr key={post.slug}>
          <td><span className="aw-stack"><strong>{post.title}</strong><small>/blog/{post.slug}</small></span></td><td>{post.category}</td>
          <td>{post.publishedAt ? <Badge tone="green">Published</Badge> : <Badge tone="amber">Draft</Badge>}</td>
          <td className="aw-nowrap">{formatDate(post.updatedAt || post.publishedAt)}</td>
          <td><div className="aw-row-actions">{post.publishedAt && <a className="aw-btn aw-btn-ghost aw-btn-sm" href={'/blog/' + post.slug} target="_blank" rel="noreferrer"><ExternalLink size={15} />View</a>}<Button size="sm" icon={<Pencil size={15} />} onClick={() => onEdit(post)}>Edit</Button></div></td>
        </tr>)}</tbody>
      </table></div>}
    {pager}
  </Card>
}

function ArticleDrawer({ post, busy, onClose, save }: { post?: Post; busy: boolean; onClose: () => void; save: (data: Record<string, unknown>) => Promise<void> }) {
  const [title, setTitle] = useState(post?.title || '')
  const [slug, setSlug] = useState(post?.slug || '')
  const [touched, setTouched] = useState(Boolean(post))
  const slugFromTitle = (value: string) => value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80)
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const value = (name: string) => String(form.get(name) || '').trim()
    void save({
      slug, title, category: value('category'), description: value('description'), body: value('body'), published: form.get('published') === 'on',
      ...(value('image') ? { image: value('image') } : {}), ...(value('seoTitle') ? { seoTitle: value('seoTitle') } : {}), ...(value('seoDescription') ? { seoDescription: value('seoDescription') } : {}),
    })
  }
  return <Drawer open wide title={post ? 'Edit article' : 'New article'} onClose={onClose}
    footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" type="submit" form="aw-article" disabled={busy}>Save article</Button></>}>
    <form id="aw-article" className="aw-form aw-form-grid" onSubmit={submit}>
      <Field label="Title" wide><input required maxLength={180} value={title} onChange={event => { setTitle(event.target.value); if (!touched) setSlug(slugFromTitle(event.target.value)) }} /></Field>
      <Field label="Web address" hint={'/blog/' + (slug || '…')}><input required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={80} value={slug} readOnly={Boolean(post)} onChange={event => { setTouched(true); setSlug(event.target.value) }} /></Field>
      <Field label="Category"><input required maxLength={180} name="category" defaultValue={post?.category || 'Wedding'} list="aw-blog-categories" /><datalist id="aw-blog-categories"><option>Wedding</option><option>Ideas</option><option>Guides</option><option>Bengali wedding</option></datalist></Field>
      <Field label="Summary" wide hint="Shown in the article list. Up to 400 characters."><textarea required rows={2} maxLength={400} name="description" defaultValue={post?.description} /></Field>
      <Field label="Article text" wide hint="Separate paragraphs with a blank line."><textarea required rows={14} maxLength={30000} name="body" defaultValue={post?.body} /></Field>
      <Field label="Cover image (optional)" hint="A site image path such as /images/bengali.webp."><input name="image" pattern="/images/[a-z0-9\-]+\.webp" defaultValue={post?.image || ''} placeholder="/images/bengali.webp" /></Field>
      <Field label="SEO title (optional)"><input name="seoTitle" maxLength={180} defaultValue={post?.seoTitle || ''} /></Field>
      <Field label="SEO description (optional)" wide><textarea name="seoDescription" rows={2} maxLength={200} defaultValue={post?.seoDescription || ''} /></Field>
      <label className="aw-check aw-field-wide"><input type="checkbox" name="published" defaultChecked={Boolean(post?.publishedAt)} /> Published — visible on the blog</label>
    </form>
  </Drawer>
}

/* ------------------------------------------------------------ Reports */

type Total = { source: string; method: string; _sum: { amount: number | null }; _count: number }
const methods: Record<string, string> = { ONLINE: 'Razorpay Checkout', LINK: 'Razorpay Payment Link', OFFLINE: 'Offline (cash / UPI / bank)' }
const day = (offset = 0) => new Date(Date.now() + IST + offset * 86_400_000).toISOString().slice(0, 10)
function presetRange(preset: string): [string, string] {
  const today = day()
  if (preset === 'today') return [today, today]
  if (preset === '7d') return [day(-6), today]
  if (preset === '30d') return [day(-29), today]
  if (preset === 'month') return [today.slice(0, 8) + '01', today]
  if (preset === 'year') return [today.slice(0, 5) + '01-01', today]
  return ['', '']
}

export function ReportsPage() {
  const [preset, setPreset] = useState('30d')
  const [[from, to], setRange] = useState<[string, string]>(() => presetRange('30d'))
  const [rows, setRows] = useState<Total[]>()
  const [error, setError] = useState('')
  const load = useCallback((start: string, end: string) => {
    setRows(undefined); setError('')
    const params = new URLSearchParams()
    if (start) params.set('from', start)
    if (end) params.set('to', end)
    api<Total[]>('/admin/reports' + (params.size ? '?' + params : '')).then(setRows).catch(reason => { setRows([]); setError((reason as Error).message) })
  }, [])
  useEffect(() => { load(from, to) }, [load, from, to])
  const totals = useMemo(() => {
    const list = rows || []
    const sum = (filter: (row: Total) => boolean) => list.filter(filter).reduce((acc, row) => ({ amount: acc.amount + (row._sum.amount || 0), count: acc.count + row._count }), { amount: 0, count: 0 })
    return { all: sum(() => true), online: sum(row => row.method !== 'OFFLINE'), offline: sum(row => row.method === 'OFFLINE'), admin: sum(row => row.source === 'ADMIN') }
  }, [rows])
  const choose = (value: string) => { setPreset(value); if (value !== 'custom') setRange(presetRange(value)) }
  const label = from || to ? `${from ? formatDate(from + 'T00:00:00+05:30') : 'the beginning'} – ${to ? formatDate(to + 'T00:00:00+05:30') : 'today'}` : 'All time'
  return <>
    <PageHeader title="Sales reports" description="Paid orders by sale source and payment method. Dates use India Standard Time."
      actions={<>
        <Button icon={<RefreshCw size={16} />} onClick={() => load(from, to)}>Refresh</Button>
        <Button icon={<Download size={16} />} disabled={!rows?.length} onClick={() => downloadCsv(`sales-${from || 'start'}-to-${to || 'today'}.csv`, [['Source', 'Payment method', 'Paid orders', 'Collected (INR)'], ...(rows || []).map(row => [row.source === 'ADMIN' ? 'Admin-assisted' : 'Self-service', methods[row.method] || row.method, row._count, (row._sum.amount || 0) / 100])])}>Export CSV</Button>
      </>} />
    <Card>
      <Toolbar>
        <Chips label="Period" value={preset} onChange={choose} options={[{ value: 'today', label: 'Today' }, { value: '7d', label: 'Last 7 days' }, { value: '30d', label: 'Last 30 days' }, { value: 'month', label: 'This month' }, { value: 'year', label: 'This year' }, { value: 'all', label: 'All time' }, { value: 'custom', label: 'Custom' }]} />
        {preset === 'custom' && <div className="aw-daterange">
          <label>From<input type="date" value={from} max={to || undefined} onChange={event => setRange([event.target.value, to])} /></label>
          <label>To<input type="date" value={to} min={from || undefined} onChange={event => setRange([from, event.target.value])} /></label>
        </div>}
      </Toolbar>
      <p className="aw-muted aw-period">Showing <strong>{label}</strong></p>
    </Card>
    <Stats items={[
      { label: 'Revenue', value: money(totals.all.amount), hint: totals.all.count + ' paid orders' },
      { label: 'Online (Razorpay)', value: money(totals.online.amount), hint: totals.online.count + ' orders', tone: 'green' },
      { label: 'Offline', value: money(totals.offline.amount), hint: totals.offline.count + ' orders', tone: 'amber' },
      { label: 'Average order', value: money(totals.all.count ? Math.round(totals.all.amount / totals.all.count) : 0), hint: totals.admin.count + ' admin-assisted', tone: 'blue' },
    ]} />
    {error && <p className="aw-alert aw-alert-error">{error}</p>}
    <Card title="Breakdown">
      {!rows ? <p className="aw-muted">Loading report…</p> : !rows.length ? <Empty title="No paid orders in this period" text="Try a longer period." /> : <div className="aw-table-scroll"><table className="aw-table">
        <thead><tr><th>Source</th><th>Payment method</th><th className="aw-num">Paid orders</th><th className="aw-num">Collected</th><th>Share</th></tr></thead>
        <tbody>{[...rows].sort((a, b) => (b._sum.amount || 0) - (a._sum.amount || 0)).map(row => { const share = totals.all.amount ? Math.round((row._sum.amount || 0) * 100 / totals.all.amount) : 0; return <tr key={row.source + row.method}>
          <td>{row.source === 'ADMIN' ? <Badge tone="violet">Admin-assisted</Badge> : <Badge tone="blue">Self-service</Badge>}</td><td>{methods[row.method] || row.method}</td>
          <td className="aw-num">{row._count}</td><td className="aw-num"><strong>{money(row._sum.amount || 0)}</strong></td>
          <td><div className="aw-share"><span style={{ width: share + '%' }} /><em>{share}%</em></div></td>
        </tr> })}</tbody>
        <tfoot><tr><th colSpan={2}>Total</th><th className="aw-num">{totals.all.count}</th><th className="aw-num">{money(totals.all.amount)}</th><th /></tr></tfoot>
      </table></div>}
    </Card>
  </>
}
