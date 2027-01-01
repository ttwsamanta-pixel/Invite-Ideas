'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { InvitationData } from './adapter'
import { MusicButton } from './InvitationPrimitives'
import { Alpona, AlponaCorner, CeremonyIcon, ThreadKnot } from './gantchhora-art'
import { banglaTime } from './invite-kit'
import './gantchhora.css'

const FONTS = 'https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,600;1,9..144,400&family=Hind+Siliguri:wght@300;400;500;600&family=Tiro+Bangla:ital@0;1&display=swap'

type Lang = 'bn' | 'en'
type Ceremony = 'akd' | 'bibaho'

const copy = {
  en: {
    toggle: 'বাংলায় দেখুন', open: 'Untie the knot', skip: 'Skip', invited: 'An invitation for you',
    headline: 'We are tying the knot', families: 'With the blessings of our families', invite: 'Your presence will make our new beginning complete.',
    countdown: 'Until the big day', units: ['days', 'hours', 'minutes', 'seconds'], events: 'The celebrations',
    eventsCount: (n: string) => `${n} ${n === '1' ? 'occasion' : 'occasions'} to celebrate together`,
    map: 'Directions', calendar: 'Save to calendar', story: 'How we found each other', gallery: 'Little moments', details: 'Good to know',
    rsvp: 'Will you join us?', rsvpLead: 'Write back to us, it means the world.', closing: 'We will be waiting for you', love: 'With love',
    photo: 'Photo', of: 'of',
    blessing: { akd: 'In the name of Allah, the Most Gracious, the Most Merciful', bibaho: 'Shri Shri Prajapataye Namah' },
    ceremonyLine: { akd: 'request the honour of your presence at their Akd', bibaho: 'request the honour of your presence at their Shubho Bibaho' },
  },
  bn: {
    toggle: 'View in English', open: 'গাঁটছড়া খুলুন', skip: 'এড়িয়ে যান', invited: 'আপনার জন্য একটি নিমন্ত্রণ',
    headline: 'গাঁটছড়া বাঁধছি আমরা', families: 'দুই পরিবারের আশীর্বাদে', invite: 'আমাদের নতুন পথচলার শুরুতে আপনার উপস্থিতি একান্ত কাম্য।',
    countdown: 'শুভদিনের অপেক্ষায়', units: ['দিন', 'ঘণ্টা', 'মিনিট', 'সেকেন্ড'], events: 'অনুষ্ঠানমালা',
    eventsCount: (n: string) => `একসাথে উদযাপনের ${n}টি আয়োজন`,
    map: 'পথনির্দেশ', calendar: 'ক্যালেন্ডারে রাখুন', story: 'আমাদের গল্প', gallery: 'টুকরো মুহূর্ত', details: 'জেনে রাখুন',
    rsvp: 'আপনি আসছেন তো?', rsvpLead: 'একটু জানিয়ে দিন, খুব খুশি হব।', closing: 'আপনার অপেক্ষায় রইলাম', love: 'ভালোবাসা সহ',
    photo: 'ছবি', of: '/',
    blessing: { akd: 'বিসমিল্লাহির রাহমানির রাহিম', bibaho: 'শ্রী শ্রী প্রজাপতয়ে নমঃ' },
    ceremonyLine: { akd: 'শুভ আকদ অনুষ্ঠানে আপনাকে সাদর আমন্ত্রণ', bibaho: 'শুভ বিবাহ অনুষ্ঠানে আপনাকে সাদর আমন্ত্রণ' },
  },
}

const PRIVATE_FIELDS = ['ceremony', 'family-first', 'family-second']

function numberFormat(lang: Lang) {
  return new Intl.NumberFormat(lang === 'bn' ? 'bn-BD' : 'en-IN', { useGrouping: false })
}

function formatWhen(iso: string, lang: Lang, timeZone: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return { day: '', time: '' }
  const locale = lang === 'bn' ? 'bn-BD' : 'en-IN'
  return {
    day: new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone }).format(date),
    time: lang === 'bn' ? banglaTime(date, timeZone) : new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', timeZone }).format(date).replace(/[\u00a0\u202f]/g, ' '),
  }
}

function calendarUrl(title: string, iso: string, location: string) {
  const start = new Date(iso)
  if (Number.isNaN(start.getTime())) return undefined
  const stamp = (date: Date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const params = new URLSearchParams({ action: 'TEMPLATE', text: title, dates: stamp(start) + '/' + stamp(new Date(start.getTime() + 3 * 3_600_000)) })
  if (location) params.set('location', location)
  return 'https://calendar.google.com/calendar/render?' + params.toString()
}

function useCountdown(date?: string) {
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
  return parts
}

/** Reveals sections as they scroll in. Runs again once the invitation is opened and its content exists. */
function useScrollReveal(root: React.RefObject<HTMLElement | null>, active: boolean) {
  useEffect(() => {
    const element = root.current
    if (!active || !element || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target) }
    }), { threshold: 0.15 })
    element.querySelectorAll<HTMLElement>('[data-reveal]').forEach(item => { item.dataset.revealReady = ''; observer.observe(item) })
    return () => observer.disconnect()
  }, [root, active])
}

function Opening({ names, title, t, onDone }: { names: string; title: string; t: typeof copy.en; onDone: () => void }) {
  const [opening, setOpening] = useState(false)
  useEffect(() => {
    if (!opening) return
    const timer = window.setTimeout(onDone, 2900)
    return () => window.clearTimeout(timer)
  }, [opening, onDone])
  const start = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) onDone()
    else setOpening(true)
  }
  return <section className="gc-opening" data-opening={opening} aria-label={t.invited}>
    <p className="gc-opening-kicker">{t.invited}</p>
    <div className="gc-card" aria-hidden="true">
      <div className="gc-card-inner">
        <Alpona className="gc-card-alpona" />
        <span>{title}</span>
        <strong>{names}</strong>
      </div>
      <div className="gc-panel gc-panel-left"><Alpona className="gc-panel-art" tone="white" /></div>
      <div className="gc-panel gc-panel-right"><Alpona className="gc-panel-art" tone="white" /></div>
      <div className="gc-knot">
        <svg viewBox="0 0 120 120" focusable="false">
          <path className="gc-knot-tie" pathLength={1} d="M0 60H34C48 60 54 40 46 30C38 20 22 30 30 44C38 58 70 64 84 52C96 42 86 24 74 30C62 36 70 58 86 60H120" fill="none" stroke="#a3172b" strokeWidth="5" strokeLinecap="round" />
          <path className="gc-knot-tie" pathLength={1} d="M0 60H34C48 60 54 40 46 30C38 20 22 30 30 44C38 58 70 64 84 52C96 42 86 24 74 30C62 36 70 58 86 60H120" fill="none" stroke="#fffaf0" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M58 62l-8 34M62 62l8 34" stroke="#a3172b" strokeWidth="3" strokeLinecap="round" />
          <circle cx="50" cy="98" r="4" fill="#e0a526" /><circle cx="70" cy="98" r="4" fill="#e0a526" />
        </svg>
      </div>
    </div>
    <strong className="gc-opening-names">{names}</strong>
    <div className="gc-opening-controls">
      {!opening && <button type="button" className="gc-btn gc-btn-solid" onClick={start}>{t.open}</button>}
      <button type="button" className="gc-btn" onClick={onDone}>{t.skip}</button>
    </div>
  </section>
}

export default function GantchhoraWedding({ data }: { data: InvitationData }) {
  const [lang, setLang] = useState<Lang>(data.language === 'bn' ? 'bn' : 'en')
  const [opened, setOpened] = useState(false)
  const root = useRef<HTMLElement>(null)
  const finish = useCallback(() => setOpened(true), [])
  useScrollReveal(root, opened)
  useEffect(() => { if (opened) root.current?.querySelector<HTMLElement>('.gc-hero')?.focus({ preventScroll: true }) }, [opened])

  const t = copy[lang]
  const sections = data.sections
  const detail = (key: string) => data.guestDetails.find(field => field.key === key)?.value?.trim() ?? ''
  const ceremony: Ceremony = detail('ceremony') === 'bibaho' ? 'bibaho' : 'akd'
  const first = data.groomName || data.names
  const second = data.brideName
  const families = [{ name: first, line: detail('family-first') }, { name: second, line: detail('family-second') }].filter(item => item.name && item.line)
  const numbers = numberFormat(lang)
  const countdown = useCountdown(sections.includes('countdown') ? data.countdownAt : undefined)
  const heroWhen = data.countdownAt ? formatWhen(data.countdownAt, lang, data.timezone) : undefined
  const gallery = sections.includes('gallery') ? data.gallery : []
  const showEvents = sections.includes('events') && data.events.length > 0
  const otherDetails = data.guestDetails.filter(field => !PRIVATE_FIELDS.includes(field.key))

  return <main ref={root} className={'gc-site gc-lang-' + lang} lang={lang}>
    <link rel="stylesheet" href={FONTS} precedence="default" />
    <div className="gc-toolbar">
      <div className="gc-lang" role="group" aria-label={t.toggle}>
        <button type="button" aria-pressed={lang === 'bn'} onClick={() => setLang('bn')}>বাং</button>
        <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>EN</button>
      </div>
    </div>

    {!opened ? <Opening names={data.names} title={data.title} t={t} onDone={finish} /> : <>
      {sections.includes('music') && <MusicButton url={data.musicUrl} />}

      <header className="gc-hero" tabIndex={-1}>
        <Alpona className="gc-hero-alpona" />
        <p className="gc-blessing">{t.blessing[ceremony]}</p>
        <p className="gc-kicker">{t.headline}</p>
        <h1 className="gc-names">
          {second ? <><span>{first}</span><em aria-hidden="true">&amp;</em><span className="gc-sr"> &amp; </span><span>{second}</span></> : data.names}
        </h1>
        <p className="gc-ceremony-line">{t.ceremonyLine[ceremony]}</p>
        {heroWhen?.day && <p className="gc-hero-date">{heroWhen.day}{data.venue && <><i aria-hidden="true">✦</i>{data.venue}</>}</p>}
      </header>

      <div className="gc-divider" data-reveal><ThreadKnot /></div>

      {(families.length > 0 || (sections.includes('family') && data.welcomeMessage)) && <section className="gc-section" data-reveal>
        <div className="gc-letter">
          <AlponaCorner className="gc-corner gc-corner-tl" /><AlponaCorner className="gc-corner gc-corner-tr" />
          <AlponaCorner className="gc-corner gc-corner-bl" /><AlponaCorner className="gc-corner gc-corner-br" />
          <p className="gc-eyebrow">{t.families}</p>
          {families.map((family, index) => <div className="gc-family" key={family.name}>
            {index > 0 && <span className="gc-family-join" aria-hidden="true">❦</span>}
            <p className="gc-family-line">{family.line}</p>
            <p className="gc-family-name">{family.name}</p>
          </div>)}
          <p className="gc-letter-note">{sections.includes('family') && data.welcomeMessage ? data.welcomeMessage : t.invite}</p>
        </div>
      </section>}

      {countdown && <section className="gc-countdown" aria-label={t.countdown} data-reveal>
        <p className="gc-eyebrow">{t.countdown}</p>
        <div className="gc-count-grid" role="timer" aria-live="off">
          {countdown.map((value, index) => <div key={index}><b>{numbers.format(value).padStart(2, numbers.format(0))}</b><span>{t.units[index]}</span></div>)}
        </div>
      </section>}

      {showEvents && <section className="gc-section gc-events" data-reveal>
        <h2>{t.events}</h2>
        <p className="gc-lead">{t.eventsCount(numbers.format(data.events.length))}</p>
        <ol className="gc-event-list">
          {data.events.map(event => {
            const when = formatWhen(event.startsAt, lang, data.timezone)
            const calendar = calendarUrl(event.title, event.startsAt, [event.venue, event.address].filter(Boolean).join(', '))
            return <li className="gc-event" key={event.id} data-reveal>
              <div className="gc-event-icon"><CeremonyIcon name={event.title} /></div>
              <div className="gc-event-body">
                <h3>{event.title}</h3>
                {event.address && <p className="gc-event-note">{event.address}</p>}
                <p className="gc-event-when">{when.day}<br />{when.time}</p>
                {event.venue && <p className="gc-event-venue">{event.venue}</p>}
                <div className="gc-event-links">
                  {event.mapUrl && <a className="gc-btn" href={event.mapUrl} target="_blank" rel="noreferrer">{t.map}</a>}
                  {calendar && <a className="gc-btn" href={calendar} target="_blank" rel="noreferrer">{t.calendar}</a>}
                </div>
              </div>
            </li>
          })}
        </ol>
      </section>}

      {sections.includes('story') && data.story && <section className="gc-section gc-story" data-reveal>
        <div className="gc-divider gc-divider-inline"><ThreadKnot /></div>
        <h2>{t.story}</h2>
        <p>{data.story}</p>
      </section>}

      {gallery.length > 0 && <section className="gc-section gc-gallery" data-reveal>
        <h2>{t.gallery}</h2>
        <div className="gc-strip" tabIndex={0} aria-label={t.gallery}>
          {gallery.map((src, index) => <figure key={src + index} className="gc-frame">
            <img src={src} alt={`${t.photo} ${numbers.format(index + 1)} ${t.of} ${numbers.format(gallery.length)}`} loading="lazy" />
          </figure>)}
        </div>
      </section>}

      {otherDetails.length > 0 && <section className="gc-section gc-details" data-reveal>
        <h2>{t.details}</h2>
        <dl>{otherDetails.map(field => <div key={field.key}><dt>{field.label}</dt><dd>{field.value}</dd></div>)}</dl>
      </section>}

      {data.rsvpEnabled && <section className="gc-section gc-rsvp" data-reveal>
        <h2>{t.rsvp}</h2>
        <p className="gc-lead">{t.rsvpLead}</p>
        <div className="gc-rsvp-card">{data.rsvp}</div>
      </section>}

      <footer className="gc-footer" data-reveal>
        <div className="gc-divider gc-divider-inline"><ThreadKnot /></div>
        <p className="gc-closing">{t.closing}</p>
        <p className="gc-love">{t.love}</p>
        <p className="gc-footer-names">{data.names}</p>
        <Alpona className="gc-footer-alpona" />
      </footer>
    </>}
  </main>
}
