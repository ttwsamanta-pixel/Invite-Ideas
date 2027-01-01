'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { InvitationData } from './adapter'
import { MusicButton } from './InvitationPrimitives'
import { CeremonyIcon } from './gantchhora-art'
import { calendarUrl, detailReader, formatWhen, mainEvent, twoDigits, useCountdown, useOpening, useScrollReveal } from './invite-kit'
import './lal-jharokha.css'

// Lal Jharokha: a red-and-gold royal wedding website. Guests break a monogram seal on a gold envelope,
// then scroll through an arched hero, countdown, families card, an event menu and one card per event.

const FONTS = 'https://fonts.googleapis.com/css2?family=Great+Vibes&family=Marcellus&family=Mulish:wght@300;400;600&family=Hind+Siliguri:wght@400;600&family=Tiro+Bangla&display=swap'

const copy = {
  en: {
    seal: 'Tap the seal', skip: 'Skip', letter: 'Your invitation awaits', marrying: 'are getting married', until: 'until we say I do',
    units: ['Days', 'Hours', 'Mins', 'Secs'], families: 'Together with their families', invite: 'joyfully invite you to celebrate their wedding',
    blessings: 'With love and blessings of', celebrations: 'The celebrations', celebrationsTitle: 'Join us for every ritual', celebrationsLead: 'Each one is sweeter with you there. Tap an occasion to see the details.',
    event: 'Wedding event', date: 'Date', time: 'Time', venue: 'Venue', directions: 'Get directions', calendar: 'Add to calendar',
    story: 'Our story', gallery: 'Moments', note: 'A note from us', details: 'Good to know', rsvp: 'Kindly respond', thanks: 'With love',
  },
  bn: {
    seal: 'সিলমোহরে ছোঁয়া দিন', skip: 'এড়িয়ে যান', letter: 'আপনার জন্য নিমন্ত্রণ', marrying: 'বিবাহবন্ধনে আবদ্ধ হতে চলেছেন', until: 'শুভক্ষণের আর বাকি',
    units: ['দিন', 'ঘণ্টা', 'মিনিট', 'সেকেন্ড'], families: 'দুই পরিবারের পক্ষ থেকে', invite: 'শুভ বিবাহ উপলক্ষে আপনাকে সাদর আমন্ত্রণ জানাই',
    blessings: 'আশীর্বাদ ও ভালোবাসায়', celebrations: 'অনুষ্ঠানসূচি', celebrationsTitle: 'প্রতিটি অনুষ্ঠানে আপনাকে চাই', celebrationsLead: 'আপনার উপস্থিতিতে প্রতিটি আচার আরও মধুর। বিস্তারিত দেখতে অনুষ্ঠানটি বেছে নিন।',
    event: 'বিবাহ অনুষ্ঠান', date: 'তারিখ', time: 'সময়', venue: 'স্থান', directions: 'পথনির্দেশ', calendar: 'ক্যালেন্ডারে যোগ করুন',
    story: 'আমাদের গল্প', gallery: 'মুহূর্তগুলি', note: 'আমাদের কথা', details: 'জেনে রাখুন', rsvp: 'উপস্থিতি জানান', thanks: 'ভালোবাসা সহ',
  },
  hi: {
    seal: 'मुहर को छुएं', skip: 'छोड़ें', letter: 'आपका निमंत्रण', marrying: 'विवाह बंधन में बंधने जा रहे हैं', until: 'शुभ घड़ी में बाकी',
    units: ['दिन', 'घंटे', 'मिनट', 'सेकंड'], families: 'अपने परिवारों के साथ', invite: 'अपने विवाह समारोह में आपको सादर आमंत्रित करते हैं',
    blessings: 'आशीर्वाद सहित', celebrations: 'समारोह', celebrationsTitle: 'हर रस्म में आपका साथ चाहिए', celebrationsLead: 'आपके साथ हर रस्म और भी खास है। विवरण देखने के लिए समारोह चुनें।',
    event: 'विवाह समारोह', date: 'तारीख़', time: 'समय', venue: 'स्थान', directions: 'रास्ता देखें', calendar: 'कैलेंडर में जोड़ें',
    story: 'हमारी कहानी', gallery: 'यादें', note: 'हमारी ओर से', details: 'ज़रूरी जानकारी', rsvp: 'उपस्थिति बताएं', thanks: 'प्रेम सहित',
  },
}

const PRIVATE_FIELDS = ['invocation', 'hashtag', 'family-first', 'family-second']

/** Scalloped velvet valance that runs the full width of the page. */
function Valance() {
  return <svg className="lj-valance" aria-hidden="true" focusable="false">
    <defs><pattern id="lj-scallop" width="72" height="84" x="50%" patternUnits="userSpaceOnUse">
      <path d="M0 0H72V30C72 56 50 58 36 66C22 58 0 56 0 30Z" fill="#8d1524" /><path d="M14 0C14 30 22 48 36 62M58 0C58 30 50 48 36 62M36 0V62" stroke="#5f0a16" strokeWidth="2" fill="none" opacity=".7" />
      <path d="M0 30C0 56 22 58 36 66C50 58 72 56 72 30" stroke="#e8c376" strokeWidth="2.5" fill="none" /><path d="M0 22C2 47 22 50 36 57C50 50 70 47 72 22" stroke="#e8c376" strokeWidth="1" strokeDasharray="1 5" strokeLinecap="round" fill="none" />
      <circle cx="36" cy="69" r="3.5" fill="#e8c376" /><path d="M32 73h8l2 10H30Z" fill="#c99a46" /><path d="M0 1.5H72" stroke="#e8c376" strokeWidth="3" />
    </pattern></defs>
    <rect width="100%" height="83" fill="url(#lj-scallop)" />
  </svg>
}

/** A velvet curtain gathered to one side by a gold cord. */
function Curtain({ side }: { side: 'left' | 'right' }) {
  return <svg className={`lj-curtain lj-curtain-${side}`} viewBox="0 0 200 420" aria-hidden="true" focusable="false">
    <path d="M0 0H200C190 120 130 210 40 262C62 310 66 360 60 420H0Z" fill="#8d1524" />
    <path d="M160 0C150 110 100 200 34 256M120 0C114 100 80 190 28 252M80 0C78 100 56 180 20 250M40 0C40 100 30 180 12 248M34 268C46 320 48 370 44 420M20 270C28 320 30 370 28 420" stroke="#5f0a16" strokeWidth="5" fill="none" opacity=".65" />
    <path d="M200 0C190 120 130 210 40 262C62 310 66 360 60 420" stroke="#e8c376" strokeWidth="3" fill="none" /><path d="M0 250C18 264 32 266 46 258" stroke="#e8c376" strokeWidth="9" strokeLinecap="round" fill="none" />
  </svg>
}

/** Small lotus-and-dome finial used above headings. */
function Finial({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 80 40" aria-hidden="true" focusable="false">
    <path d="M40 4c4 6 4 12 0 18-4-6-4-12 0-18Z" fill="#e8c376" />
    <path d="M40 22c-8-2-14-8-16-14 8 0 14 6 16 14Zm0 0c8-2 14-8 16-14-8 0-14 6-16 14Z" fill="none" stroke="#e8c376" strokeWidth="1.4" />
    <path d="M12 30h56M24 36h32" stroke="#e8c376" strokeWidth="1.2" strokeLinecap="round" />
    <circle cx="40" cy="30" r="2.4" fill="#e8c376" />
  </svg>
}

/** A row of hanging brass lanterns. */
function Lanterns({ className }: { className?: string }) {
  const xs = [20, 60, 100, 140, 180, 220, 260, 300]
  return <svg className={className} viewBox="0 0 320 90" aria-hidden="true" focusable="false">
    {xs.map((x, i) => {
      const drop = i % 2 ? 46 : 26
      return <g key={x} transform={`translate(${x} 0)`} className="lj-lantern" style={{ animationDelay: `${i * 0.35}s` }}>
        <path d={`M0 0V${drop}`} stroke="#c99a46" strokeWidth="1" />
        <path d={`M-6 ${drop}h12l3 6h-18Z`} fill="#c99a46" />
        <path d={`M-8 ${drop + 6}h16l-2 16h-12Z`} fill="#f3c766" fillOpacity=".9" stroke="#c99a46" />
        <path d={`M-5 ${drop + 22}h10l-5 6Z`} fill="#c99a46" />
        <circle cy={drop + 14} r="9" fill="#ffd77a" opacity=".22" />
      </g>
    })}
  </svg>
}

function Envelope({ initials, names, t, onDone }: { initials: string; names: string; t: typeof copy.en; onDone: () => void }) {
  const { playing: opening, start: open } = useOpening(3200, onDone)
  return <section className="lj-opening" data-opening={opening}>
    <div className="lj-envelope">
      <div className="lj-env-back" />
      <div className="lj-env-letter"><span>{t.letter}</span><strong>{names}</strong></div>
      <div className="lj-env-pocket" />
      <div className="lj-env-flap" />
      <button type="button" className="lj-seal" onClick={open} disabled={opening} aria-label={t.seal}>
        <span>{initials}</span>
      </button>
    </div>
    <p className="lj-opening-hint">{t.seal}</p>
    <button type="button" className="lj-skip" onClick={onDone}>{t.skip}</button>
  </section>
}

export default function LalJharokha({ data }: { data: InvitationData }) {
  const t = copy[data.language] ?? copy.en
  const [opened, setOpened] = useState(false)
  const root = useRef<HTMLElement>(null)
  const finish = useCallback(() => setOpened(true), [])
  useScrollReveal(root, opened)
  useEffect(() => { if (opened) root.current?.querySelector<HTMLElement>('.lj-hero')?.focus({ preventScroll: true }) }, [opened])

  const sections = data.sections
  const detail = detailReader(data)
  const wedding = mainEvent(data.events)
  const weddingDay = wedding && formatWhen(wedding.startsAt, data.language, data.timezone).day
  const first = data.groomName || data.names
  const second = data.brideName
  const initials = [first, second].filter(Boolean).map(name => Array.from(name.trim())[0] ?? '').join(' · ')
  const hashtag = detail('hashtag')
  const invocation = detail('invocation')
  const families = [detail('family-first'), detail('family-second')].filter(Boolean)
  const countdown = useCountdown(sections.includes('countdown') ? wedding?.startsAt : undefined)
  const gallery = sections.includes('gallery') ? data.gallery : []
  const showEvents = sections.includes('events') && data.events.length > 0
  const otherDetails = data.guestDetails.filter(field => !PRIVATE_FIELDS.includes(field.key))
  const scrollTo = (id: string) => root.current?.querySelector('#' + id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return <main ref={root} className="lj-site">
    <link rel="stylesheet" href={FONTS} precedence="default" />
    {!opened ? <Envelope initials={initials} names={data.names} t={t} onDone={finish} /> : <>
      {sections.includes('music') && <MusicButton url={data.musicUrl} />}

      <Curtain side="left" /><Curtain side="right" /><Valance />
      <header className="lj-hero" tabIndex={-1}>
        <Finial className="lj-finial" />
        {invocation && <p className="lj-invocation">{invocation}</p>}
        <h1 className="lj-names">
          {second ? <><span>{first}</span><em aria-hidden="true">&amp;</em><span className="lj-sr"> &amp; </span><span>{second}</span></> : data.names}
        </h1>
        <p className="lj-marrying">{t.marrying}</p>
        {hashtag && <p className="lj-hashtag">{hashtag}</p>}
        <div className="lj-hero-meta">
          {weddingDay && <p><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></svg>{weddingDay}</p>}
          {wedding?.venue && <p><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12Z" /><circle cx="12" cy="9" r="2.5" /></svg>{wedding.venue}</p>}
        </div>
        {countdown && <div className="lj-countdown" role="timer" aria-live="off">
          {countdown.map((value, index) => <div key={t.units[index]}><b>{twoDigits(value, data.language)}</b><span>{t.units[index]}</span></div>)}
        </div>}
        {countdown && <p className="lj-until">{t.until}</p>}
        {gallery[0] && <figure className="lj-portrait"><img src={gallery[0]} alt="" /></figure>}
      </header>

      <section className="lj-section" data-reveal>
        <div className="lj-scroll-card">
          <Finial className="lj-finial lj-finial-dark" />
          <p className="lj-caps">{t.families}<br />{t.invite}</p>
          <p className="lj-card-names">{first}{second && <><em>&amp;</em>{second}</>}</p>
          {families.length > 0 && <>
            <p className="lj-caps lj-small">{t.blessings}</p>
            {families.map(line => <p className="lj-family" key={line}>{line}</p>)}
          </>}
          {weddingDay && <p className="lj-caps lj-small lj-card-date">{weddingDay}{wedding?.venue && <><br />{wedding.venue}</>}</p>}
        </div>
      </section>

      {showEvents && <section className="lj-section lj-celebrations" data-reveal>
        <div className="lj-panel">
          <Lanterns className="lj-lanterns" />
          <p className="lj-caps lj-gold">{t.celebrations}</p>
          <h2>{t.celebrationsTitle}</h2>
          <p className="lj-lead">{t.celebrationsLead}</p>
          <nav className="lj-chips" aria-label={t.celebrations}>
            {data.events.map((event, index) => <button type="button" key={event.id} onClick={() => scrollTo('lj-event-' + index)}>
              <CeremonyIcon name={event.title} className="lj-chip-icon" /><span>{event.title}</span>
            </button>)}
          </nav>
        </div>
      </section>}

      {showEvents && data.events.map((event, index) => {
        const calendar = calendarUrl(event, data.names)
        const when = formatWhen(event.startsAt, data.language, data.timezone)
        const photo = gallery.length > 1 ? gallery[(index % (gallery.length - 1)) + 1] : undefined
        return <section className="lj-section" id={'lj-event-' + index} key={event.id} data-reveal>
          <article className="lj-event">
            <Finial className="lj-finial" />
            <p className="lj-caps lj-gold">{t.event}</p>
            <h2 className="lj-event-title">{event.title}</h2>
            <div className="lj-event-art">
              {photo ? <img src={photo} alt="" loading="lazy" /> : <CeremonyIcon name={event.title} />}
            </div>
            {event.address && <p className="lj-event-note">{event.address}</p>}
            <dl className="lj-event-facts">
              <div><dt>{t.date}</dt><dd>{when.day}</dd></div>
              {when.time && <div><dt>{t.time}</dt><dd>{when.time}</dd></div>}
              {event.venue && <div><dt>{t.venue}</dt><dd>{event.venue}</dd></div>}
            </dl>
            <div className="lj-event-actions">
              {event.mapUrl && <a className="lj-btn" href={event.mapUrl} target="_blank" rel="noreferrer">{t.directions}</a>}
              {calendar && <a className="lj-btn lj-btn-gold" href={calendar} target="_blank" rel="noreferrer">{t.calendar}</a>}
            </div>
          </article>
        </section>
      })}

      {sections.includes('story') && data.story && <section className="lj-section" data-reveal>
        <div className="lj-panel lj-story">
          <Finial className="lj-finial" />
          <p className="lj-caps lj-gold">{t.story}</p>
          <p className="lj-story-text">{data.story}</p>
        </div>
      </section>}

      {gallery.length > 0 && <section className="lj-section" data-reveal>
        <p className="lj-caps lj-gold">{t.gallery}</p>
        <div className="lj-gallery">
          {gallery.map((src, index) => <figure key={src + index}><img src={src} alt="" loading="lazy" /></figure>)}
        </div>
      </section>}

      {sections.includes('family') && data.welcomeMessage && <section className="lj-section" data-reveal>
        <div className="lj-note">
          <p className="lj-caps">{t.note}</p>
          <p className="lj-note-text">{data.welcomeMessage}</p>
          <p className="lj-note-sign">{data.names}</p>
        </div>
      </section>}

      {otherDetails.length > 0 && <section className="lj-section" data-reveal>
        <div className="lj-panel">
          <p className="lj-caps lj-gold">{t.details}</p>
          <dl className="lj-details">{otherDetails.map(field => <div key={field.key}><dt>{field.label}</dt><dd>{field.value}</dd></div>)}</dl>
        </div>
      </section>}

      {data.rsvpEnabled && <section className="lj-section lj-rsvp" data-reveal>
        <p className="lj-caps lj-gold">{t.rsvp}</p>
        {data.rsvp}
      </section>}

      <footer className="lj-footer">
        <Finial className="lj-finial" />
        <p className="lj-caps lj-gold">{t.thanks}</p>
        <p className="lj-footer-names">{data.names}</p>
        {hashtag && <p className="lj-hashtag">{hashtag}</p>}
      </footer>
    </>}
  </main>
}
