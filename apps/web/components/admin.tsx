'use client'
import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2, CircleAlert, X } from 'lucide-react'
import { api, HttpError } from '../lib/client'
import type { Template } from '../lib/data'
import { AdminOverview, AdminWorkspace, sectionSlug, sections, type Intent, type Section } from './admin-workspace'
import type { AdminData } from './admin/types'
import { ActivityPage, CategoriesPage, CustomersPage, InvitationsPage, MusicPage, OrdersPage, PaymentLinksPage, PaymentsPage } from './admin/pages'
import { TemplatesPage } from './admin/templates'
import { SettingsPage, type SettingsTab } from './admin/settings'
import { ContentPage, CouponsPage, ReportsPage } from './admin/marketing'

const fromHash = (): Section | undefined => {
  const value = window.location.hash.slice(1).split('/')[0]
  return sections.find(section => sectionSlug(section) === value)
}

type Toast = { id: number; tone: 'success' | 'error'; text: string }

export function Admin() {
  const router = useRouter()
  const [section, setSection] = useState<Section>('Dashboard')
  const [intent, setIntent] = useState<Intent>()
  const [settingsTab, setSettingsTab] = useState<SettingsTab>()
  const [account, setAccount] = useState<{ name: string; email: string }>()
  const [data, setData] = useState<AdminData>()
  const [templates, setTemplates] = useState<Template[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [toasts, setToasts] = useState<Toast[]>([])

  const toast = useCallback((tone: Toast['tone'], text: string) => {
    const id = Date.now() + Math.random()
    setToasts(current => [...current.slice(-2), { id, tone, text }])
    setTimeout(() => setToasts(current => current.filter(item => item.id !== id)), tone === 'error' ? 8000 : 4500)
  }, [])

  const select = useCallback((next: Section, nextIntent?: Intent, tab?: SettingsTab) => {
    setSection(next); setIntent(nextIntent); setSettingsTab(tab)
    const hash = '#' + sectionSlug(next)
    if (window.location.hash !== hash) window.history.pushState(null, '', next === 'Dashboard' ? window.location.pathname : hash)
    window.scrollTo({ top: 0 })
  }, [])

  useEffect(() => {
    const sync = () => { setSection(fromHash() || 'Dashboard'); setIntent(undefined) }
    sync()
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])

  useEffect(() => { document.title = section + ' · Super Admin' }, [section])

  useEffect(() => {
    let active = true
    Promise.all([api<AdminData>('/admin'), api<Template[]>('/admin/templates'), api<{ name: string; email: string }>('/auth/me')])
      .then(([items, designs, profile]) => { if (active) { setData(items); setTemplates(designs); setAccount(profile) } })
      .catch(failure => {
        if (!active) return
        if (failure instanceof HttpError && failure.status === 401) router.replace('/login')
        else setError(failure instanceof HttpError && failure.status === 403 ? 'This workspace requires an admin account.' : failure.message)
      })
    return () => { active = false }
  }, [router])

  const run = useCallback(async (action: () => Promise<unknown>, success: string) => {
    setBusy(true)
    try {
      await action()
      const [items, designs] = await Promise.all([api<AdminData>('/admin'), api<Template[]>('/admin/templates')])
      setData(items); setTemplates(designs); toast('success', success)
      return true
    } catch (failure) {
      if (failure instanceof HttpError && failure.status === 401) router.replace('/login')
      toast('error', (failure as Error).message || 'Something went wrong.')
      return false
    } finally { setBusy(false) }
  }, [router, toast])

  const page = section + ':' + (intent || '')
  return <AdminWorkspace section={section} select={select} data={data} templates={templates} account={account}>
    {error && <p role="alert" className="aw-alert aw-alert-error">{error}</p>}
    {!data && !error && <div className="aw-loading" role="status"><span />Loading admin panel…</div>}
    {data && <div className="aw-module" key={page}>
      {section === 'Dashboard' && <AdminOverview name={account?.name} data={data} templates={templates} select={select} />}
      {section === 'Reports' && <ReportsPage />}
      {section === 'Orders' && <OrdersPage data={data} />}
      {section === 'Payments' && <PaymentsPage data={data} openSettings={() => select('Settings', undefined, 'payments')} />}
      {section === 'Payment Links' && <PaymentLinksPage data={data} run={run} busy={busy} />}
      {section === 'Coupons' && <CouponsPage run={run} busy={busy} />}
      {section === 'Customers' && <CustomersPage data={data} run={run} busy={busy} startAdd={intent === 'add-customer'} />}
      {section === 'Invitations' && <InvitationsPage data={data} run={run} busy={busy} />}
      {section === 'Templates' && <TemplatesPage templates={templates} run={run} busy={busy} startAdd={intent === 'add-template'} />}
      {section === 'Categories' && <CategoriesPage run={run} busy={busy} />}
      {section === 'Music Library' && <MusicPage run={run} busy={busy} startAdd={intent === 'add-music'} />}
      {section === 'CMS' && <ContentPage run={run} busy={busy} />}
      {section === 'Settings' && <SettingsPage run={run} busy={busy} tab={settingsTab} />}
      {section === 'Activity Logs' && <ActivityPage data={data} />}
    </div>}
    <div className="aw-toasts" aria-live="polite">{toasts.map(item => <div key={item.id} className={'aw-toast aw-toast-' + item.tone} role={item.tone === 'error' ? 'alert' : 'status'}>
      {item.tone === 'success' ? <CheckCircle2 size={18} /> : <CircleAlert size={18} />}<span>{item.text}</span>
      <button aria-label="Dismiss" onClick={() => setToasts(current => current.filter(toast => toast.id !== item.id))}><X size={15} /></button>
    </div>)}</div>
  </AdminWorkspace>
}
