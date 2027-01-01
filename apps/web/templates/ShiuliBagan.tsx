'use client'

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import type { InvitationData } from './adapter'
import { CeremonyIcon } from './gantchhora-art'
import { MusicButton } from './InvitationPrimitives'
import { calendarUrl, detailReader, formatWhen, groupByDay, mainEvent, ScratchCard, twoDigits, useCountdown, useOpening, useScrollReveal } from './invite-kit'
import './shiuli-bagan.css'

// Shiuli Bagan: an autumn-morning Bengal garden. Guests brush shiuli flowers off a brass plate to open the
// invitation, rub a foil card to find the date, and follow the celebrations day by day.

const FONTS = 'https://fonts.googleapis.com/css2?family=Gilda+Display&family=Hind+Siliguri:wght@400;500;600&family=Petit+Formal+Script&family=Tiro+Bangla:ital@0;1&display=swap'

const copy = {
  en: {
    hint: 'Touch the flowers', open: 'Open the invitation', skip: 'Skip', plate: 'You are invited', hero: 'A garden, two families and a promise', down: 'Walk in',
    families: 'With our families beside us', invite: 'We would love you to be there when we begin our life together', and: 'and',
    date: 'Mark the day', dateHint: 'Rub the card to find our date, or', dateShow: 'show it', units: ['Days', 'Hours', 'Minutes', 'Seconds'],
    gallery: 'Petals we kept', previous: 'Previous photo', next: 'Next photo', story: 'How it bloomed', events: 'Day by day', dayOf: (n: string) => `Day ${n}`,
    directions: 'Directions', calendar: 'Add to calendar', note: 'From both of us', details: 'Before you come', rsvp: 'Will you be with us?', closing: 'See you in the garden',
  },
  bn: {
    hint: 'ফুলগুলো ছুঁয়ে দিন', open: 'নিমন্ত্রণ খুলুন', skip: 'এড়িয়ে যান', plate: 'আপনার নিমন্ত্রণ', hero: 'শিউলি ঝরা এক সকালে, নতুন পথচলা', down: 'ভিতরে আসুন',
    families: 'দুই পরিবারকে পাশে নিয়ে', invite: 'আমাদের নতুন জীবনের শুরুতে আপনাকে পাশে চাই', and: 'ও',
    date: 'দিনটি মনে রাখবেন', dateHint: 'তারিখ জানতে কার্ডটি ঘষুন, অথবা', dateShow: 'দেখে নিন', units: ['দিন', 'ঘণ্টা', 'মিনিট', 'সেকেন্ড'],
    gallery: 'কুড়িয়ে রাখা মুহূর্ত', previous: 'আগের ছবি', next: 'পরের ছবি', story: 'যেভাবে ফুটল ভালোবাসা', events: 'দিনে দিনে আয়োজন', dayOf: (n: string) => `দিন ${n}`,
    directions: 'পথনির্দেশ', calendar: 'ক্যালেন্ডারে রাখুন', note: 'আমাদের দুজনের কথা', details: 'আসার আগে জেনে নিন', rsvp: 'আপনি থাকছেন তো?', closing: 'দেখা হবে শিউলিতলায়',
  },
  hi: {
    hint: 'फूलों को छुएं', open: 'निमंत्रण खोलें', skip: 'छोड़ें', plate: 'आप आमंत्रित हैं', hero: 'फूलों की छांव में एक नई शुरुआत', down: 'अंदर आइए',
    families: 'दोनों परिवारों के साथ', invite: 'हमारे नए जीवन की शुरुआत में आपका साथ चाहते हैं', and: 'और',
    date: 'यह दिन याद रखें', dateHint: 'तारीख़ जानने के लिए कार्ड को रगड़ें, या', dateShow: 'देख लें', units: ['दिन', 'घंटे', 'मिनट', 'सेकंड'],
    gallery: 'सहेजे हुए पल', previous: 'पिछली तस्वीर', next: 'अगली तस्वीर', story: 'कैसे खिला यह रिश्ता', events: 'दिन ब दिन समारोह', dayOf: (n: string) => `दिन ${n}`,
    directions: 'रास्ता देखें', calendar: 'कैलेंडर में जोड़ें', note: 'हम दोनों की ओर से', details: 'आने से पहले', rsvp: 'क्या आप आ रहे हैं?', closing: 'बगिया में मिलते हैं',
  },
}

const PRIVATE_FIELDS = ['family-first', 'family-second']
const round = (value: number) => Math.round(value * 10) / 10

/** One shiuli: six twisted ivory petals around a saffron heart. */
function Flower({ x, y, size = 1, turn = 0 }: { x: number; y: number; size?: number; turn?: number }) {
  return <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
    {[0, 60, 120, 180, 240, 300].map(angle => <path key={angle} d="M0 0C-5-4-7-11-3-17C0-15 3-17 6-14C7-9 4-4 0 0Z" transform={`rotate(${angle})`} fill="#fffdf6" stroke="#e9dcc6" strokeWidth=".6" />)}
    <circle r="3.6" fill="#ee7f2d" /><circle r="1.5" fill="#b9501a" />
  </g>
}

const leaf = 'M0 0C8-10 22-12 34-4C24 6 10 8 0 0Z'

function Branch({ className }: { className?: string }) {
  const leaves = [[38, 26, 30], [70, 34, -38], [104, 44, 40], [136, 46, -30], [168, 52, 48], [198, 50, -20], [22, 60, 70], [52, 92, 20], [60, 124, 96]]
  const flowers = [[60, 48, 1, 10], [96, 30, .8, 40], [126, 66, 1.05, 20], [160, 36, .85, 5], [190, 68, .95, 30], [226, 50, .75, 15], [34, 84, .95, 25], [66, 108, .8, 8], [38, 140, .7, 40]]
  return <svg className={className} viewBox="0 0 250 170" aria-hidden="true" focusable="false">
    <path d="M-6 8C50 30 120 46 232 50M12 18C30 60 44 90 46 146M96 40C112 54 122 62 128 74" fill="none" stroke="#8a6a4c" strokeWidth="3" strokeLinecap="round" />
    {leaves.map(([x, y, turn]) => <path key={x} d={leaf} transform={`translate(${x} ${y}) rotate(${turn})`} fill={turn > 25 ? '#7f9d68' : '#9db585'} />)}
    {flowers.map(([x, y, size, turn]) => <Flower key={x + y} x={x} y={y} size={size} turn={turn} />)}
  </svg>
}

/** Garden scene: soft sun, cotton clouds, a flower-hung pavilion and a field of kash grass. */
function Garden({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 480 400" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
    <circle cx="240" cy="150" r="104" fill="#ffd9a8" opacity=".55" /><circle cx="240" cy="150" r="72" fill="#ffe9c6" opacity=".8" />
    <g fill="#fff" opacity=".85"><path d="M18 120c6-22 34-26 46-10c14-14 40-6 42 12c18-2 24 18 10 22H22c-18-2-18-22-4-24Z" /><path d="M360 78c5-17 27-20 36-8c11-11 32-5 33 9c14-1 19 14 8 17h-74c-14-1-14-17-3-18Z" /></g>
    <path d="M-1500 290C-1300 240-1100 300-900 276S-560 250-380 284S-120 312 0 288C70 250 130 268 200 280S360 244 480 286C600 320 700 250 860 270S1180 300 1320 268S1700 250 1980 290V402H-1500Z" fill="#cfdcb9" /><path d="M-1500 322C-1200 290-900 336-600 312S-180 336 0 320C90 296 190 316 260 312S400 296 480 318C640 340 800 296 1000 314S1500 336 1980 316V402H-1500Z" fill="#b7cb9b" />
    <g>
      <path d="M150 170Q240 78 330 170Z" fill="#f2a7a0" /><path d="M196 138Q240 84 284 138Q264 156 240 156T196 138Z" fill="#f8c9bf" /><path d="M240 112V92" stroke="#c2914a" strokeWidth="3" /><circle cx="240" cy="89" r="5" fill="#c2914a" />
      {[158, 322].map(x => <g key={x}><path d={`M${x} 168V326`} stroke="#c2914a" strokeWidth="8" /><path d={`M${x - 10} 326h20`} stroke="#a87735" strokeWidth="6" /></g>)}
      {[204, 276].map(x => <path key={x} d={`M${x} 168V318`} stroke="#d9ae6c" strokeWidth="4" />)}
      <path d="M154 172C150 220 166 250 158 300M326 172C330 220 314 250 322 300" stroke="#fff6ea" strokeWidth="10" fill="none" opacity=".85" />
      <path d="M146 170h188" stroke="#c2914a" strokeWidth="6" strokeLinecap="round" />
      {[0, 1, 2, 3, 4].map(i => <path key={i} d={`M${152 + i * 35} 174q17.5 26 35 0`} stroke="#e98a3a" strokeWidth="5" strokeDasharray="1 6" strokeLinecap="round" fill="none" />)}
      {[0, 1, 2, 3, 4, 5].map(i => <Flower key={i} x={152 + i * 35} y={174} size={.62} turn={i * 17} />)}
      <path d="M140 332h200l16 14H124Z" fill="#f6e3cd" /><path d="M124 346h232v10H124Z" fill="#e3c7a6" />
      <rect x="196" y="300" width="36" height="22" rx="4" fill="#b8433f" /><rect x="248" y="300" width="36" height="22" rx="4" fill="#b8433f" /><path d="M196 312h36M248 312h36" stroke="#f0c36c" strokeWidth="2" />
    </g>
    {Array.from({ length: 150 }, (_, i) => {
      const x = i < 75 ? 122 - i * 12 : 350 + (i - 75) * 12
      const height = 60 + (i * 37) % 48
      const lean = i % 2 ? 9 : -7
      return <g key={i} transform={`translate(${x} 400)`}>
        <path d={`M0 0Q${lean / 2} ${-height / 2} ${lean} ${-height}`} stroke="#93a774" strokeWidth="1.6" fill="none" />
        <path d={`M${lean} ${-height + 14}q-8-20 4-44q10 22-4 44Z`} fill="#fffaf2" stroke="#ece0cf" strokeWidth=".7" />
      </g>
    })}
    {[[176, 372, .8], [214, 384, .6], [262, 374, .75], [300, 386, .65], [238, 366, .5]].map(([x, y, size]) => <Flower key={x} x={x} y={y} size={size} turn={x} />)}
  </svg>
}

// Flowers spread over the plate on a sunflower spiral, each with its own direction to fall away.
const SCATTER = Array.from({ length: 74 }, (_, i) => {
  const angle = i * 2.39996
  const radius = 15.5 * Math.sqrt(i + .4)
  const x = round(Math.cos(angle) * radius), y = round(Math.sin(angle) * radius)
  return { x, y, size: round(1.05 + (i % 4) * .12), turn: (i * 47) % 360, dx: round(x * 2.4 + (i % 5) * 12 - 24), dy: round(y * 1.5 + 190 + (i % 7) * 16), delay: (i * 29) % 420 }
})

function Plate({ names, t, onDone }: { names: string; t: typeof copy.en; onDone: () => void }) {
  const { playing, start } = useOpening(3000, onDone)
  return <section className="sb-opening" data-opening={playing}>
    <Branch className="sb-branch sb-branch-left" /><Branch className="sb-branch sb-branch-right" />
    <button type="button" className="sb-plate" onClick={start} disabled={playing} aria-label={t.open}>
      <span className="sb-plate-text"><small>{t.plate}</small><strong>{names}</strong></span>
      <svg viewBox="-160 -160 320 320" aria-hidden="true" focusable="false">
        {SCATTER.map((item, i) => <g key={i} className="sb-loose" style={{ '--dx': item.dx + 'px', '--dy': item.dy + 'px', transitionDelay: item.delay + 'ms' } as CSSProperties}>
          <Flower x={item.x} y={item.y} size={item.size} turn={item.turn} />
        </g>)}
      </svg>
    </button>
    <p className="sb-hint">{t.hint}</p>
    <button type="button" className="sb-skip" onClick={onDone}>{t.skip}</button>
  </section>
}

function Carousel({ images, t }: { images: string[]; t: typeof copy.en }) {
  const strip = useRef<HTMLDivElement>(null)
  const move = (step: number) => {
    const element = strip.current
    if (!element) return
    const width = element.clientWidth
    const last = element.scrollWidth - width
    const target = element.scrollLeft + step * width
    element.scrollTo({ left: target > last + 8 ? 0 : target < -8 ? last : target, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }
  return <div className="sb-carousel">
    <div className="sb-strip" ref={strip} tabIndex={0} role="group" aria-label={t.gallery}>
      {images.map((src, index) => <figure key={src + index}><img src={src} alt="" loading="lazy" /></figure>)}
    </div>
    {images.length > 1 && <div className="sb-arrows"><button type="button" aria-label={t.previous} onClick={() => move(-1)}>‹</button><button type="button" aria-label={t.next} onClick={() => move(1)}>›</button></div>}
  </div>
}

export default function ShiuliBagan({ data }: { data: InvitationData }) {
  const t = copy[data.language] ?? copy.en
  const [opened, setOpened] = useState(false)
  const root = useRef<HTMLElement>(null)
  const finish = useCallback(() => setOpened(true), [])
  useScrollReveal(root, opened)
  useEffect(() => { if (opened) root.current?.querySelector<HTMLElement>('.sb-hero')?.focus({ preventScroll: true }) }, [opened])

  const has = (section: string) => data.sections.includes(section)
  const detail = detailReader(data)
  const first = data.groomName || data.names
  const second = data.brideName
  const wedding = mainEvent(data.events)
  const when = wedding && formatWhen(wedding.startsAt, data.language, data.timezone)
  const countdown = useCountdown(has('countdown') ? wedding?.startsAt : undefined)
  const days = has('events') ? groupByDay(data.events, data.timezone) : []
  const otherDetails = data.guestDetails.filter(field => !PRIVATE_FIELDS.includes(field.key))

  return <main ref={root} className="sb-site">
    <link rel="stylesheet" href={FONTS} precedence="default" />
    {!opened ? <Plate names={data.names} t={t} onDone={finish} /> : <>
      {has('music') && <MusicButton url={data.musicUrl} />}
      <header className="sb-hero" tabIndex={-1}>
        <Branch className="sb-branch sb-branch-left" /><Branch className="sb-branch sb-branch-right" />
        <div className="sb-fall" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <svg key={i} viewBox="-20 -20 40 40"><Flower x={0} y={0} /></svg>)}</div>
        <p className="sb-tagline">{t.hero}</p>
        <h1>{second ? <>{first} <em>{t.and}</em> {second}</> : data.names}</h1>
        <a className="sb-down" href="#sb-families">{t.down}<span aria-hidden="true">↓</span></a>
        <Garden className="sb-garden" />
      </header>

      <section className="sb-section" id="sb-families" data-reveal>
        <p className="sb-eyebrow">{t.families}</p>
        <div className="sb-couple">
          <div><h2>{first}</h2>{detail('family-first') && <p>{detail('family-first')}</p>}</div>
          {second && <><span className="sb-join" aria-hidden="true"><svg viewBox="-20 -20 40 40"><Flower x={0} y={0} /></svg></span>
            <div><h2>{second}</h2>{detail('family-second') && <p>{detail('family-second')}</p>}</div></>}
        </div>
        <p className="sb-invite">{t.invite}</p>
      </section>

      {when?.day && <section className="sb-section sb-date" data-reveal>
        <h2>{t.date}</h2>
        <ScratchCard className="sb-scratch" foil={['#e9a15a', '#f7d7a1', '#d98a45']} hint={t.dateHint} label={t.dateShow}>
          <div className="sb-date-card"><strong>{when.short}</strong><span>{when.day.split(/[,،]/)[0]} · {when.time}</span></div>
        </ScratchCard>
        {countdown && <div className="sb-count" role="timer" aria-live="off">{countdown.map((value, i) => <div key={t.units[i]}><b>{twoDigits(value, data.language)}</b><span>{t.units[i]}</span></div>)}</div>}
      </section>}

      {has('story') && data.story && <section className="sb-section sb-story" data-reveal><h2>{t.story}</h2><p>{data.story}</p></section>}

      {has('gallery') && data.gallery.length > 0 && <section className="sb-section" data-reveal><h2>{t.gallery}</h2><Carousel images={data.gallery} t={t} /></section>}

      {days.length > 0 && <section className="sb-section sb-events">
        <h2 data-reveal>{t.events}</h2>
        {days.map((events, dayIndex) => <div className="sb-day" key={events[0].id}>
          <div className="sb-day-head" data-reveal><b>{t.dayOf(twoDigits(dayIndex + 1, data.language).replace(/^[0০०]/, ''))}</b><span>{formatWhen(events[0].startsAt, data.language, data.timezone).day}</span></div>
          {events.map(event => {
            const calendar = calendarUrl(event, data.names)
            return <article className="sb-event" key={event.id} data-tone={data.events.indexOf(event) % 4} data-reveal>
              <div className="sb-event-top"><CeremonyIcon name={event.title} /><h3>{event.title}</h3><p>{formatWhen(event.startsAt, data.language, data.timezone).time}</p></div>
              <div className="sb-event-body">
                {event.address && <p className="sb-event-note">{event.address}</p>}
                {event.venue && <p className="sb-event-venue">{event.venue}</p>}
                <div className="sb-actions">
                  {event.mapUrl && <a href={event.mapUrl} target="_blank" rel="noreferrer">{t.directions}</a>}
                  {calendar && <a href={calendar} target="_blank" rel="noreferrer">{t.calendar}</a>}
                </div>
              </div>
            </article>
          })}
        </div>)}
      </section>}

      {has('family') && data.welcomeMessage && <section className="sb-section sb-note" data-reveal><p className="sb-eyebrow">{t.note}</p><blockquote>{data.welcomeMessage}</blockquote></section>}

      {otherDetails.length > 0 && <section className="sb-section" data-reveal><h2>{t.details}</h2><dl className="sb-details">{otherDetails.map(field => <div key={field.key}><dt>{field.label}</dt><dd>{field.value}</dd></div>)}</dl></section>}

      {data.rsvpEnabled && <section className="sb-section sb-rsvp" data-reveal><h2>{t.rsvp}</h2>{data.rsvp}</section>}

      <footer className="sb-footer"><p>{t.closing}</p><strong>{data.names}</strong><Garden className="sb-garden" /></footer>
    </>}
  </main>
}
