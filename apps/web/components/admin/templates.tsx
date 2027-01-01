'use client'
import Image from 'next/image'
import { useMemo, useState, type FormEvent } from 'react'
import { Download, ExternalLink, LayoutGrid, List, Pencil, Plus, Star } from 'lucide-react'
import { api } from '../../lib/client'
import { money, type Template } from '../../lib/data'
import type { Run } from './types'
import { Badge, Button, Card, Chips, Drawer, Empty, Field, PageHeader, SearchBox, Stats, StatusBadge, Switch, Tabs, Toolbar, downloadCsv, formatDate, usePages } from './ui'

type State = 'PUBLISHED' | 'UNPUBLISHED' | 'ARCHIVED'
const stateOf = (template: Template): State => template.archivedAt ? 'ARCHIVED' : template.active ? 'PUBLISHED' : 'UNPUBLISHED'
const tiers = ['Basic', 'Standard', 'Premium', 'Luxury']

function readFile(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1])
    reader.onerror = () => reject(new Error('The image could not be read.'))
    reader.readAsDataURL(file)
  })
}

export function TemplatesPage({ templates, run, busy, startAdd }: { templates: Template[]; run: Run; busy: boolean; startAdd?: boolean }) {
  const [query, setQuery] = useState('')
  const [state, setState] = useState<'all' | State>('all')
  const [category, setCategory] = useState('all')
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [editing, setEditing] = useState<Template>()
  const [creating, setCreating] = useState(Boolean(startAdd))
  const categories = useMemo(() => [...new Map(templates.map(item => [item.categoryId, item.category?.name || item.categoryId])).entries()].sort((a, b) => a[1].localeCompare(b[1])), [templates])
  const rows = templates
    .filter(item => (state === 'all' || stateOf(item) === state) && (category === 'all' || item.categoryId === category))
    .filter(item => !query || (item.name + ' ' + item.slug + ' ' + item.style + ' ' + (item.culture || '')).toLocaleLowerCase().includes(query.toLocaleLowerCase()))
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0) || a.name.localeCompare(b.name))
  const { rows: page, pager } = usePages(rows, view === 'grid' ? 24 : 30)
  const count = (value: State) => templates.filter(item => stateOf(item) === value).length
  const setStatus = (item: Template, status: State) => run(() => api('/admin/templates/' + item.slug + '/status', 'POST', { status }),
    status === 'PUBLISHED' ? `“${item.name}” is now live on the storefront.` : status === 'ARCHIVED' ? `“${item.name}” archived.` : `“${item.name}” hidden from the storefront.`)
  const setFeatured = (item: Template, featured: boolean) => run(() => api('/admin/templates/' + item.slug + '/featured', 'POST', { featured }), featured ? `“${item.name}” featured.` : `“${item.name}” no longer featured.`)

  return <>
    <PageHeader title="Templates" description="Switch templates on or off for the storefront, change prices and details, and publish new versions."
      actions={<>
        <Button icon={<Download size={16} />} onClick={() => downloadCsv('templates.csv', [['Slug', 'Name', 'Category', 'Tier', 'Offer price', 'Regular price', 'Status', 'Featured', 'Version'], ...rows.map(item => [item.slug, item.name, item.categoryId, item.classification, item.offerPrice / 100, item.regularPrice / 100, stateOf(item), item.featured ? 'Yes' : 'No', item.versions[0]?.number ?? ''])])}>Export</Button>
        <Button variant="primary" icon={<Plus size={16} />} onClick={() => setCreating(true)}>New template</Button>
      </>} />
    <Stats items={[
      { label: 'All templates', value: templates.length }, { label: 'Live', value: count('PUBLISHED'), tone: 'green' },
      { label: 'Hidden', value: count('UNPUBLISHED'), tone: 'amber' }, { label: 'Archived', value: count('ARCHIVED') },
    ]} />
    <Card>
      <Toolbar>
        <SearchBox value={query} onChange={setQuery} placeholder="Search name, slug, style or culture" />
        <Chips label="Status" value={state} onChange={setState} options={[{ value: 'all', label: 'All', count: templates.length }, { value: 'PUBLISHED', label: 'Live', count: count('PUBLISHED') }, { value: 'UNPUBLISHED', label: 'Hidden', count: count('UNPUBLISHED') }, { value: 'ARCHIVED', label: 'Archived', count: count('ARCHIVED') }]} />
        <select className="aw-select" aria-label="Category" value={category} onChange={event => setCategory(event.target.value)}>
          <option value="all">All categories</option>{categories.map(([slug, name]) => <option key={slug} value={slug}>{name}</option>)}
        </select>
        <div className="aw-viewtoggle" role="radiogroup" aria-label="Layout">
          <button type="button" role="radio" aria-checked={view === 'grid'} aria-label="Grid" onClick={() => setView('grid')}><LayoutGrid size={17} /></button>
          <button type="button" role="radio" aria-checked={view === 'list'} aria-label="List" onClick={() => setView('list')}><List size={17} /></button>
        </div>
      </Toolbar>
      {!page.length ? <Empty title="No templates match" text="Try another status, category or search." /> : view === 'grid' ? <div className="aw-template-grid">
        {page.map(item => { const status = stateOf(item); return <article key={item.slug} className={'aw-template' + (status !== 'PUBLISHED' ? ' aw-template-off' : '')} id={'aw-item-' + item.slug}>
          <div className="aw-template-art">
            <Image src={item.image} alt="" width={360} height={276} unoptimized />
            <button type="button" className="aw-star" aria-pressed={item.featured} aria-label={item.featured ? 'Remove from featured' : 'Mark as featured'} title={item.featured ? 'Featured' : 'Mark as featured'} disabled={busy} onClick={() => setFeatured(item, !item.featured)}><Star size={16} /></button>
          </div>
          <div className="aw-template-body">
            <div className="aw-template-title"><strong>{item.name}</strong><StatusBadge status={status} /></div>
            <small>{item.category?.name || item.categoryId} · {item.style}</small>
            <div className="aw-template-price"><strong>{money(item.offerPrice)}</strong>{item.regularPrice > item.offerPrice && <s>{money(item.regularPrice)}</s>}<Badge tone={item.classification === 'Premium' || item.classification === 'Luxury' ? 'plum' : 'grey'}>{item.classification}</Badge></div>
          </div>
          <footer>
            <label className="aw-switch-label"><Switch checked={status === 'PUBLISHED'} label={(status === 'PUBLISHED' ? 'Hide ' : 'Publish ') + item.name} disabled={busy} onChange={value => setStatus(item, value ? 'PUBLISHED' : 'UNPUBLISHED')} /><span>{status === 'PUBLISHED' ? 'Live' : 'Off'}</span></label>
            <div className="aw-row-actions">
              <a className="aw-btn aw-btn-ghost aw-btn-sm" href={'/preview/template/' + item.slug} target="_blank" rel="noreferrer" aria-label={'Preview ' + item.name}><ExternalLink size={15} /></a>
              <Button size="sm" icon={<Pencil size={15} />} onClick={() => setEditing(item)}>Edit</Button>
            </div>
          </footer>
        </article> })}
      </div> : <div className="aw-table-scroll"><table className="aw-table">
        <thead><tr><th>Template</th><th>Category</th><th>Tier</th><th>Price</th><th>Version</th><th>Featured</th><th>Live</th><th aria-label="Actions" /></tr></thead>
        <tbody>{page.map(item => { const status = stateOf(item); return <tr key={item.slug}>
          <td><div className="aw-person"><Image src={item.image} alt="" width={52} height={40} unoptimized /><span><strong>{item.name}</strong><small>{item.slug}</small></span></div></td>
          <td>{item.category?.name || item.categoryId}</td><td>{item.classification}</td>
          <td><span className="aw-stack"><strong>{money(item.offerPrice)}</strong>{item.regularPrice > item.offerPrice && <small><s>{money(item.regularPrice)}</s></small>}</span></td>
          <td>v{item.versions[0]?.number ?? '—'}</td>
          <td><button type="button" className="aw-star aw-star-inline" aria-pressed={item.featured} aria-label={item.featured ? 'Remove from featured' : 'Mark as featured'} disabled={busy} onClick={() => setFeatured(item, !item.featured)}><Star size={16} /></button></td>
          <td>{status === 'ARCHIVED' ? <Badge>Archived</Badge> : <Switch checked={status === 'PUBLISHED'} label={'Live: ' + item.name} disabled={busy} onChange={value => setStatus(item, value ? 'PUBLISHED' : 'UNPUBLISHED')} />}</td>
          <td><div className="aw-row-actions"><a className="aw-btn aw-btn-ghost aw-btn-sm" href={'/preview/template/' + item.slug} target="_blank" rel="noreferrer"><ExternalLink size={15} />Preview</a><Button size="sm" icon={<Pencil size={15} />} onClick={() => setEditing(item)}>Edit</Button></div></td>
        </tr> })}</tbody>
      </table></div>}
      {pager}
    </Card>
    {editing && <TemplateEditor key={editing.slug} template={editing} categories={categories} run={run} busy={busy} onClose={() => setEditing(undefined)} setStatus={setStatus} />}
    <NewTemplate open={creating} run={run} busy={busy} onClose={() => setCreating(false)} />
  </>
}

function TemplateEditor({ template, categories, run, busy, onClose, setStatus }: { template: Template; categories: [string, string][]; run: Run; busy: boolean; onClose: () => void; setStatus: (item: Template, status: State) => Promise<boolean> }) {
  const [tab, setTab] = useState<'details' | 'pricing' | 'image' | 'version'>('details')
  const [config, setConfig] = useState(JSON.stringify(template.versions[0]?.config, null, 2))
  const [configError, setConfigError] = useState('')
  const status = stateOf(template)
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const ok = await run(() => api('/admin/templates/' + template.slug, 'PATCH', {
      name: fields.get('name'), description: fields.get('description'), style: fields.get('style'), categoryId: fields.get('category'), classification: fields.get('tier'),
      culture: fields.get('culture') || null, subcategory: fields.get('subcategory') || null, sortOrder: Number(fields.get('sortOrder') || 0), ...(fields.get('image') !== template.image ? { image: fields.get('image') } : {}),
      regularPrice: Math.round(Number(fields.get('regular')) * 100), offerPrice: Math.round(Number(fields.get('offer')) * 100), featured: fields.get('featured') === 'on',
    }), 'Template saved.')
    if (ok) onClose()
  }
  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const file = new FormData(event.currentTarget).get('thumbnail')
    if (!(file instanceof File) || !file.size) return
    await run(async () => {
      if (file.size > 5_000_000) throw new Error('Choose an image under 5 MB.')
      return api('/admin/templates/' + template.slug + '/thumbnail', 'POST', { data: await readFile(file) })
    }, 'Thumbnail updated.')
  }
  async function publish() {
    let parsed: unknown
    try { parsed = JSON.parse(config); setConfigError('') } catch { setConfigError('This is not valid JSON. Check for a missing comma or quote.'); return }
    if (await run(() => api('/admin/templates/' + template.slug + '/versions', 'POST', parsed), 'New version published. New invitations use it; existing ones keep theirs.')) onClose()
  }
  return <Drawer open wide title={template.name} description={`${template.slug} · version ${template.versions[0]?.number ?? '—'}${template.createdAt ? ' · added ' + formatDate(template.createdAt) : ''}`} onClose={onClose}
    footer={tab === 'details' || tab === 'pricing' ? <><Button onClick={onClose}>Cancel</Button><Button variant="primary" type="submit" form="aw-template" disabled={busy}>Save changes</Button></>
      : tab === 'version' ? <><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={busy} onClick={publish}>Publish new version</Button></> : undefined}>
    <div className="aw-template-status">
      <StatusBadge status={status} />
      <div className="aw-row-actions">
        {status !== 'PUBLISHED' && <Button size="sm" variant="primary" disabled={busy} onClick={() => setStatus(template, 'PUBLISHED')}>Publish</Button>}
        {status === 'PUBLISHED' && <Button size="sm" disabled={busy} onClick={() => setStatus(template, 'UNPUBLISHED')}>Hide from storefront</Button>}
        {status !== 'ARCHIVED' && <Button size="sm" variant="danger" disabled={busy} onClick={() => setStatus(template, 'ARCHIVED')}>Archive</Button>}
        <a className="aw-btn aw-btn-ghost aw-btn-sm" href={'/preview/template/' + template.slug} target="_blank" rel="noreferrer"><ExternalLink size={15} />Preview</a>
      </div>
    </div>
    <Tabs value={tab} onChange={setTab} tabs={[{ value: 'details', label: 'Details' }, { value: 'pricing', label: 'Pricing' }, { value: 'image', label: 'Thumbnail' }, { value: 'version', label: 'Design settings' }]} />
    <form id="aw-template" className="aw-form aw-form-grid" onSubmit={save} hidden={tab !== 'details' && tab !== 'pricing'}>
      <div className="aw-form-grid" hidden={tab !== 'details'}>
        <Field label="Name" wide><input name="name" required maxLength={180} defaultValue={template.name} /></Field>
        <Field label="Description" wide><textarea name="description" rows={3} maxLength={4000} defaultValue={template.description} /></Field>
        <Field label="Category"><select name="category" defaultValue={template.categoryId}>{categories.map(([slug, name]) => <option key={slug} value={slug}>{name}</option>)}</select></Field>
        <Field label="Style"><input name="style" required maxLength={180} defaultValue={template.style} /></Field>
        <Field label="Culture (optional)"><input name="culture" maxLength={180} defaultValue={template.culture || ''} /></Field>
        <Field label="Subcategory (optional)"><input name="subcategory" maxLength={180} defaultValue={template.subcategory || ''} /></Field>
        <Field label="Sort order" hint="Lower numbers show first."><input name="sortOrder" type="number" min={0} max={9999} defaultValue={template.sortOrder || 0} /></Field>
        <Field label="Thumbnail path"><input name="image" required defaultValue={template.image} /></Field>
      </div>
      <div className="aw-form-grid" hidden={tab !== 'pricing'}>
        <Field label="Tier"><select name="tier" defaultValue={template.classification}>{tiers.map(tier => <option key={tier}>{tier}</option>)}</select></Field>
        <Field label="Offer price (₹)" hint="What customers pay."><input name="offer" type="number" min={1} step="0.01" required defaultValue={template.offerPrice / 100} /></Field>
        <Field label="Regular price (₹)" hint="Shown crossed out. Must be at least the offer price."><input name="regular" type="number" min={1} step="0.01" required defaultValue={template.regularPrice / 100} /></Field>
        <label className="aw-check"><input type="checkbox" name="featured" defaultChecked={template.featured} /> Show in featured templates</label>
      </div>
    </form>
    {tab === 'image' && <form className="aw-form" onSubmit={upload}>
      <div className="aw-thumb-preview"><Image src={template.image} alt="Current thumbnail" width={360} height={276} unoptimized /></div>
      <Field label="Upload a new thumbnail" hint="JPEG, PNG or WebP up to 5 MB. It is resized and converted automatically."><input type="file" name="thumbnail" accept="image/jpeg,image/png,image/webp" required /></Field>
      <div><Button variant="primary" type="submit" disabled={busy}>Upload thumbnail</Button></div>
    </form>}
    {tab === 'version' && <div className="aw-form">
      <p className="aw-note">These are the design’s technical settings: events, fields, sections and language. Publishing creates a new version. Invitations already made keep the version they started with.</p>
      {configError && <p className="aw-alert aw-alert-error">{configError}</p>}
      <textarea className="aw-code" rows={20} value={config} onChange={event => setConfig(event.target.value)} spellCheck={false} aria-label="Design settings (JSON)" />
    </div>}
  </Drawer>
}

function NewTemplate({ open, run, busy, onClose }: { open: boolean; run: Run; busy: boolean; onClose: () => void }) {
  const [value, setValue] = useState(JSON.stringify({
    slug: 'new-design', name: 'New design', description: '', image: '/images/bengali.webp', style: 'Traditional', categoryId: 'bengali-wedding', classification: 'Standard', regularPrice: 149900, offerPrice: 129900,
    config: { theme: 'ruby', names: 'Sample Names', image: '/images/bengali.webp', sections: ['events', 'countdown', 'rsvp'] },
  }, null, 2))
  const [error, setError] = useState('')
  async function create() {
    let parsed: unknown
    try { parsed = JSON.parse(value); setError('') } catch { setError('This is not valid JSON. Check for a missing comma or quote.'); return }
    if (await run(() => api('/admin/templates', 'POST', parsed), 'Template created. It starts hidden; switch it on when it is ready.')) onClose()
  }
  return <Drawer open={open} wide title="New template" description="Add a template record for a design that already exists in the code. Prices are in paise (₹1 = 100)." onClose={onClose}
    footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={busy} onClick={create}>Create template</Button></>}>
    <div className="aw-form">
      {error && <p className="aw-alert aw-alert-error">{error}</p>}
      <textarea className="aw-code" rows={22} value={value} onChange={event => setValue(event.target.value)} spellCheck={false} aria-label="Template definition (JSON)" />
    </div>
  </Drawer>
}
