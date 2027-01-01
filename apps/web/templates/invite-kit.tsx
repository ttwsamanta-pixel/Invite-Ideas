'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'
import type { InvitationData } from './adapter'

// Behaviour shared by the in-house wedding templates. Each template keeps its own artwork and layout.

type EventItem = InvitationData['events'][number]
type Language = InvitationData['language']

/** The wedding ceremony itself, so hero dates and countdowns do not point at the first pre-wedding event. */
export function mainEvent(events: EventItem[]): EventItem | undefined {
  return events.find(event => /wedding|shaadi|shadi|bibaho|biye|vivah|phere|nikah|\b(?:akd|akad)\b|বিবাহ|বিয়ে|আকদ|নিকাহ|विवाह|शादी|फेरे/iu.test(event.title)
    && !/reception|রিসেপশন|रिसेप्शन/iu.test(event.title)) ?? events[0]
}

export function detailReader(data: InvitationData) {
  return (key: string) => data.guestDetails.find(field => field.key === key)?.value.trim() ?? ''
}

/** Bengali invitations name the part of the day instead of AM/PM, for example "বিকেল ৪:৩০". */
export function banglaTime(date: Date, timeZone: string) {
  const hour = hourOf(date, timeZone)
  const minute = Number(new Intl.DateTimeFormat('en-GB', { minute: 'numeric', timeZone }).format(date))
  const period = hour >= 4 && hour < 12 ? 'সকাল' : hour >= 12 && hour < 16 ? 'দুপুর' : hour >= 16 && hour < 18 ? 'বিকেল' : hour >= 18 && hour < 20 ? 'সন্ধ্যা' : 'রাত'
  const digits = new Intl.NumberFormat('bn-BD', { useGrouping: false })
  return `${period} ${digits.format(hour % 12 || 12)}:${digits.format(minute).padStart(2, digits.format(0))}`
}

export function hourOf(date: Date, timeZone: string) {
  return Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone }).formatToParts(date).find(part => part.type === 'hour')?.value ?? 0)
}

export function formatWhen(iso: string, language: Language, timeZone: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return { day: '', short: '', time: '' }
  const locale = { en: 'en-IN', bn: 'bn-BD', hi: 'hi-IN' }[language]
  return {
    day: new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone }).format(date),
    short: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone }).format(date),
    time: language === 'bn' ? banglaTime(date, timeZone) : new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', timeZone }).format(date),
  }
}

/** Groups events by local calendar day, in date order. */
export function groupByDay(events: EventItem[], timeZone: string) {
  const key = new Intl.DateTimeFormat('en-CA', { dateStyle: 'short', timeZone })
  const days = new Map<string, EventItem[]>()
  for (const event of [...events].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))) {
    const day = key.format(new Date(event.startsAt))
    days.set(day, [...(days.get(day) ?? []), event])
  }
  return [...days.values()]
}

export function calendarUrl(event: EventItem, names: string) {
  const start = new Date(event.startsAt)
  if (Number.isNaN(start.getTime())) return undefined
  const stamp = (date: Date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const params = new URLSearchParams({ action: 'TEMPLATE', text: `${event.title} · ${names}`, dates: stamp(start) + '/' + stamp(new Date(start.getTime() + 3 * 3_600_000)) })
  if (event.venue) params.set('location', event.venue)
  if (event.address) params.set('details', event.address)
  return 'https://calendar.google.com/calendar/render?' + params.toString()
}

export function useCountdown(date?: string) {
  const [parts, setParts] = useState<number[]>()
  useEffect(() => {
    if (!date) return
    const target = new Date(date).getTime()
    const tick = () => {
      const diff = Math.max(0, target - Date.now())
      setParts([Math.floor(diff / 86_400_000), Math.floor(diff / 3_600_000) % 24, Math.floor(diff / 60_000) % 60, Math.floor(diff / 1000) % 60])
    }
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [date])
  return date ? parts : undefined
}

export function twoDigits(value: number, language: Language) {
  const digits = new Intl.NumberFormat({ en: 'en-IN', bn: 'bn-BD', hi: 'hi-IN' }[language], { useGrouping: false })
  return digits.format(value).padStart(2, digits.format(0))
}

/** Reveals [data-reveal] elements as they scroll in, once the opening has finished. */
export function useScrollReveal(root: RefObject<HTMLElement | null>, active: boolean) {
  useEffect(() => {
    const element = root.current
    if (!active || !element || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target) }
    }), { threshold: 0.1 })
    element.querySelectorAll<HTMLElement>('[data-reveal]').forEach(item => { item.dataset.revealReady = ''; observer.observe(item) })
    return () => observer.disconnect()
  }, [root, active])
}

/** Plays an opening for the given time, or finishes at once when the guest prefers reduced motion. */
export function useOpening(duration: number, onDone: () => void) {
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(onDone, duration)
    return () => window.clearTimeout(timer)
  }, [playing, duration, onDone])
  const start = () => { if (matchMedia('(prefers-reduced-motion: reduce)').matches) onDone(); else setPlaying(true) }
  return { playing, start }
}

/** A foil layer guests rub away. The content underneath stays readable to screen readers, and a button reveals it too. */
export function ScratchCard({ foil, label, hint, className = '', children }: { foil: [string, string, string]; label: string; hint: string; className?: string; children: React.ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [done, setDone] = useState(false)
  const [from, middle, to] = foil
  useEffect(() => {
    const element = canvas.current
    const context = element?.getContext('2d', { willReadFrequently: true })
    if (!element || !context) return
    const width = element.width = element.offsetWidth
    const height = element.height = element.offsetHeight
    const gradient = context.createLinearGradient(0, 0, width, height)
    gradient.addColorStop(0, from); gradient.addColorStop(.5, middle); gradient.addColorStop(1, to)
    context.fillStyle = gradient
    context.fillRect(0, 0, width, height)
    context.fillStyle = 'rgba(255,255,255,.35)'
    for (let y = 12; y < height; y += 24) for (let x = (y / 24) % 2 < 1 ? 12 : 24; x < width; x += 24) { context.beginPath(); context.arc(x, y, 1.6, 0, 7); context.fill() }
    context.globalCompositeOperation = 'destination-out'
    context.lineWidth = 42; context.lineCap = 'round'; context.lineJoin = 'round'
    let last: [number, number] | undefined
    const point = (event: PointerEvent): [number, number] => {
      const box = element.getBoundingClientRect()
      return [(event.clientX - box.left) * width / box.width, (event.clientY - box.top) * height / box.height]
    }
    const down = (event: PointerEvent) => { last = point(event); element.setPointerCapture(event.pointerId); move(event) }
    const move = (event: PointerEvent) => {
      if (!last) return
      const next = point(event)
      context.beginPath(); context.moveTo(...last); context.lineTo(next[0] + .1, next[1]); context.stroke()
      last = next
    }
    const up = () => {
      if (!last) return
      last = undefined
      const pixels = context.getImageData(0, 0, width, height).data
      let clear = 0
      for (let i = 3; i < pixels.length; i += 64) if (pixels[i] < 40) clear++
      if (clear / (pixels.length / 64) > .4) setDone(true)
    }
    element.addEventListener('pointerdown', down)
    element.addEventListener('pointermove', move)
    element.addEventListener('pointerup', up)
    element.addEventListener('pointercancel', up)
    return () => {
      element.removeEventListener('pointerdown', down)
      element.removeEventListener('pointermove', move)
      element.removeEventListener('pointerup', up)
      element.removeEventListener('pointercancel', up)
    }
  }, [from, middle, to])
  return <div className={className} data-scratched={done}>
    <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 'inherit' }}>
      {children}
      <canvas ref={canvas} aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', touchAction: 'none', cursor: 'grab', opacity: done ? 0 : 1, pointerEvents: done ? 'none' : 'auto', transition: 'opacity .7s ease' }} />
    </div>
    {!done && <p>{hint} <button type="button" onClick={() => setDone(true)}>{label}</button></p>}
  </div>
}
