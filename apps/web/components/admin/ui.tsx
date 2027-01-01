'use client'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Inbox, Search, X } from 'lucide-react'

// Building blocks shared by every admin page, so the whole workspace looks and behaves the same way.

export const dateTime = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })
export const dateOnly = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })
export const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase() || '?'
export const formatDate = (value?: string | null, withTime = false) => value ? (withTime ? dateTime : dateOnly).format(new Date(value)) : '—'

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return <header className="aw-page-head">
    <div><h1>{title}</h1>{description && <p>{description}</p>}</div>
    {actions && <div className="aw-page-actions">{actions}</div>}
  </header>
}

export function Stats({ items }: { items: { label: string; value: ReactNode; hint?: string; tone?: 'plum' | 'green' | 'amber' | 'red' | 'blue' }[] }) {
  return <div className="aw-stats">{items.map(item => <div key={item.label} className={'aw-stat aw-tone-' + (item.tone || 'plum')}>
    <span>{item.label}</span><strong>{item.value}</strong>{item.hint && <small>{item.hint}</small>}
  </div>)}</div>
}

export function Card({ title, description, actions, children, className = '' }: { title?: string; description?: string; actions?: ReactNode; children: ReactNode; className?: string }) {
  return <section className={'aw-card ' + className}>
    {(title || actions) && <div className="aw-card-head"><div>{title && <h2>{title}</h2>}{description && <p>{description}</p>}</div>{actions}</div>}
    {children}
  </section>
}

export type Tone = 'green' | 'amber' | 'red' | 'blue' | 'grey' | 'plum' | 'violet'
export function Badge({ tone = 'grey', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={'aw-badge aw-badge-' + tone}>{children}</span>
}

const statusTones: Record<string, [string, Tone]> = {
  ACTIVE: ['Active', 'green'], DRAFT: ['Draft', 'amber'], PAYMENT_PENDING: ['Payment pending', 'blue'], LOCKED: ['Locked', 'violet'], ARCHIVED: ['Archived', 'grey'],
  SUCCESS: ['Paid', 'green'], PENDING: ['Pending', 'amber'], FAILED: ['Failed', 'red'], REFUNDED: ['Refunded', 'grey'],
  PUBLISHED: ['Published', 'green'], UNPUBLISHED: ['Hidden', 'amber'],
}
export function StatusBadge({ status }: { status: string }) {
  const [label, tone] = statusTones[status] || [status.toLowerCase().replaceAll('_', ' '), 'grey' as Tone]
  return <Badge tone={tone}>{label}</Badge>
}

export function Button({ variant = 'secondary', size, icon, children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; size?: 'sm'; icon?: ReactNode }) {
  return <button type="button" {...props} className={'aw-btn aw-btn-' + variant + (size ? ' aw-btn-sm' : '') + (props.className ? ' ' + props.className : '')}>{icon}{children}</button>
}

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (value: boolean) => void; label: string; disabled?: boolean }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} title={label} className="aw-switch" disabled={disabled} onClick={() => onChange(!checked)}><span /></button>
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return <label className="aw-searchbox"><Search size={17} aria-hidden="true" /><span className="aw-sr">{placeholder}</span>
    <input type="search" value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder} />
  </label>
}

export function Chips<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string; count?: number }[]; onChange: (value: T) => void; label: string }) {
  return <div className="aw-chips" role="radiogroup" aria-label={label}>{options.map(option => <button type="button" role="radio" key={option.value} aria-checked={value === option.value} onClick={() => onChange(option.value)}>
    {option.label}{option.count !== undefined && <em>{option.count}</em>}
  </button>)}</div>
}

export function Toolbar({ children }: { children: ReactNode }) {
  return <div className="aw-filterbar">{children}</div>
}

export function Empty({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return <div className="aw-empty-state"><Inbox size={34} strokeWidth={1.4} aria-hidden="true" /><strong>{title}</strong>{text && <p>{text}</p>}{action}</div>
}

/** Client-side pagination for the loaded records. */
export function usePages<T>(rows: T[], size = 20) {
  const [page, setPage] = useState(0)
  const pages = Math.max(1, Math.ceil(rows.length / size))
  const current = Math.min(page, pages - 1)
  const slice = useMemo(() => rows.slice(current * size, current * size + size), [rows, current, size])
  return { rows: slice, pager: <Pager page={current} pages={pages} total={rows.length} size={size} onPage={setPage} /> }
}
function Pager({ page, pages, total, size, onPage }: { page: number; pages: number; total: number; size: number; onPage: (page: number) => void }) {
  if (total <= size) return total ? <p className="aw-pager-note">{total} {total === 1 ? 'record' : 'records'}</p> : null
  return <nav className="aw-pager" aria-label="Pages">
    <span>{page * size + 1}–{Math.min(total, (page + 1) * size)} of {total}</span>
    <Button size="sm" variant="ghost" icon={<ChevronLeft size={16} />} disabled={page === 0} onClick={() => onPage(page - 1)} aria-label="Previous page" />
    <Button size="sm" variant="ghost" icon={<ChevronRight size={16} />} disabled={page >= pages - 1} onClick={() => onPage(page + 1)} aria-label="Next page" />
  </nav>
}

/** A panel that slides in from the right for create and edit forms. */
export function Drawer({ open, title, description, onClose, children, footer, wide }: { open: boolean; title: string; description?: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [open, onClose])
  if (!open) return null
  return <div className="aw-drawer-layer">
    <button className="aw-drawer-scrim" aria-label="Close panel" onClick={onClose} />
    <aside className={'aw-drawer' + (wide ? ' aw-drawer-wide' : '')} role="dialog" aria-modal="true" aria-label={title}>
      <header><div><h2>{title}</h2>{description && <p>{description}</p>}</div><Button variant="ghost" size="sm" icon={<X size={18} />} onClick={onClose} aria-label="Close" /></header>
      <div className="aw-drawer-body">{children}</div>
      {footer && <footer>{footer}</footer>}
    </aside>
  </div>
}

export function Tabs<T extends string>({ value, tabs, onChange }: { value: T; tabs: { value: T; label: string; icon?: ReactNode }[]; onChange: (value: T) => void }) {
  return <div className="aw-tabs" role="tablist">{tabs.map(tab => <button type="button" role="tab" key={tab.value} aria-selected={value === tab.value} onClick={() => onChange(tab.value)}>{tab.icon}{tab.label}</button>)}</div>
}

export function Field({ label, hint, children, wide }: { label: string; hint?: ReactNode; children: ReactNode; wide?: boolean }) {
  return <label className={'aw-field' + (wide ? ' aw-field-wide' : '')}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>
}

/** Downloads rows as a CSV file, for exports from tables. */
export function downloadCsv(name: string, rows: (string | number)[][]) {
  const text = rows.map(row => row.map(cell => {
    const value = String(cell ?? '')
    return /[",\n]/.test(value) || /^[=+\-@]/.test(value) ? '"' + value.replace(/^([=+\-@])/, "'$1").replace(/"/g, '""') + '"' : value
  }).join(',')).join('\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' }))
  link.download = name
  link.click()
  URL.revokeObjectURL(link.href)
}

export function Copy({ value, label = 'Copy' }: { value: string; label?: string }) {
  const [done, setDone] = useState(false)
  return <Button size="sm" variant="ghost" onClick={() => { void navigator.clipboard?.writeText(value).then(() => { setDone(true); setTimeout(() => setDone(false), 1500) }) }}>{done ? 'Copied' : label}</Button>
}
