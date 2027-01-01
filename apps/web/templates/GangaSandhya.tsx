'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { InvitationData } from './adapter'
import { CeremonyIcon } from './gantchhora-art'
import { MusicButton } from './InvitationPrimitives'
import { calendarUrl, detailReader, formatWhen, groupByDay, hourOf, mainEvent, twoDigits, useCountdown, useOpening, useScrollReveal } from './invite-kit'
import './ganga-sandhya.css'

// Ganga Sandhya: a wedding on the river ghats. Guests light a diya to open the invitation, can switch the
// whole page between day and evening, and see every event placed on the arc of the sun.

const FONTS = 'https://fonts.googleapis.com/css2?family=Baloo+Da+2:wght@400;500;600&family=Yatra+One&family=Figtree:wght@400;500;600&display=swap'

const copy = {
  en: {
    dark: 'The ghat is waiting for a light', light: 'Light the lamp', skip: 'Skip', hero: 'By the river, with everyone we love', day: 'Day', night: 'Evening', mode: 'Scene', weds: 'weds',
    families: 'Two families, one ghat', invite: 'Come and bless us as we begin our journey together.', countdown: 'The lamps will be lit in', units: ['Days', 'Hours', 'Minutes', 'Seconds'],
    events: 'From sunrise to starlight', dayOf: (n: string) => `Day ${n}`, directions: 'Directions', calendar: 'Add to calendar', story: 'The journey so far', gallery: 'Seen from the river',
    venue: 'Where to find us', maps: 'Open in Maps', details: 'For our guests', note: 'A few words', rsvp: 'Save a seat on the ghat', closing: 'Until the lamps are lit',
  },
  bn: {
    dark: 'ঘাট অপেক্ষায় আছে একটি প্রদীপের', light: 'প্রদীপ জ্বালান', skip: 'এড়িয়ে যান', hero: 'গঙ্গার ঘাটে, প্রিয়জনদের সঙ্গে', day: 'দিন', night: 'সন্ধ্যা', mode: 'দৃশ্য', weds: 'ও',
    families: 'দুই পরিবার, এক ঘাট', invite: 'আমাদের একসঙ্গে পথচলার শুরুতে আপনার আশীর্বাদ কাম্য।', countdown: 'প্রদীপ জ্বলতে আর বাকি', units: ['দিন', 'ঘণ্টা', 'মিনিট', 'সেকেন্ড'],
    events: 'ভোর থেকে তারাভরা রাত', dayOf: (n: string) => `দিন ${n}`, directions: 'পথনির্দেশ', calendar: 'ক্যালেন্ডারে রাখুন', story: 'এতদূর পথচলা', gallery: 'নদীর পাড়ের ছবি',
    venue: 'যেখানে দেখা হবে', maps: 'ম্যাপে দেখুন', details: 'অতিথিদের জন্য', note: 'দুটি কথা', rsvp: 'ঘাটে আপনার আসন রাখি?', closing: 'প্রদীপ জ্বলা পর্যন্ত',
  },
  hi: {
    dark: 'घाट को एक दीये का इंतज़ार है', light: 'दीया जलाएं', skip: 'छोड़ें', hero: 'गंगा किनारे, अपनों के साथ', day: 'दिन', night: 'संध्या', mode: 'दृश्य', weds: 'संग',
    families: 'दो परिवार, एक घाट', invite: 'हमारे नए सफ़र की शुरुआत में आपका आशीर्वाद चाहिए।', countdown: 'दीये जलने में बाकी', units: ['दिन', 'घंटे', 'मिनट', 'सेकंड'],
    events: 'भोर से तारों भरी रात तक', dayOf: (n: string) => `दिन ${n}`, directions: 'रास्ता देखें', calendar: 'कैलेंडर में जोड़ें', story: 'अब तक का सफ़र', gallery: 'नदी किनारे की यादें',
    venue: 'यहां मिलेंगे', maps: 'मैप में देखें', details: 'मेहमानों के लिए', note: 'दो शब्द', rsvp: 'घाट पर आपकी जगह रखें?', closing: 'दीये जलने तक',
  },
}

const PRIVATE_FIELDS = ['family-first', 'family-second', 'contact']

function Diya({ x = 0, y = 0, size = 1 }: { x?: number; y?: number; size?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${size})`}>
    <circle className="gs-halo" cy="-16" r="38" />
    <path className="gs-flame" d="M0-32C9-20 8-10 0-7C-8-10-8-20 0-32Z" />
    <path d="M-20-8C-12-3 12-3 20-8C17 7 9 12 0 12S-17 7-20-8Z" fill="#b5532c" /><path d="M-20-8C-12-13 12-13 20-8C12-3-12-3-20-8Z" fill="#7d3218" />
  </g>
}

function Spire({ cx, base, w, h }: { cx: number; base: number; w: number; h: number }) {
  return <>
    <path d={`M${cx - w} ${base}C${cx - w} ${base - h * .6} ${cx - w * .4} ${base - h * .8} ${cx} ${base - h}C${cx + w * .4} ${base - h * .8} ${cx + w} ${base - h * .6} ${cx + w} ${base}Z`} />
    <path d={`M${cx} ${base - h}v${-h * .22}`} stroke="currentColor" strokeWidth="2" />
  </>
}

/** A temple with nested curved spires, drawn from its base line. */
function Temple({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return <g className="gs-temple" transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M-74 0V-46H74V0ZM-82-46Q0-64 82-46V-40H-82ZM-48-54V-88H48V-54ZM-56-88Q0-104 56-88V-82H-56Z" />
    <Spire cx={-62} base={-48} w={11} h={36} /><Spire cx={62} base={-48} w={11} h={36} /><Spire cx={-38} base={-90} w={10} h={34} /><Spire cx={38} base={-90} w={10} h={34} /><Spire cx={0} base={-94} w={19} h={66} />
    <g className="gs-window">{[-52, -26, 0, 26, 52].map(cx => <path key={cx} d={`M${cx - 7} 0V-20a7 9 0 0 1 14 0V0Z`} />)}{[-24, 0, 24].map(cx => <path key={cx} d={`M${cx - 5}-58v-14a5 7 0 0 1 10 0v14Z`} />)}</g>
  </g>
}

// The scene is composed for a 480-wide phone and keeps going on both sides, so wide screens see more river.
const PANORAMA = [-960, -480, 0, 480, 960]
const STARS = Array.from({ length: 190 }, (_, i) => [((i * 397) % 2400) - 960, ((i * 83) % 560) - 230, 0.7 + (i % 4) * 0.4])
const FLOATING = [[54, 660, .34], [92, 706, .46], [416, 664, .36], [380, 738, .5], [30, 738, .5], [452, 712, .42], [-70, 668, .36], [-190, 722, .48], [-330, 676, .38], [-480, 730, .5], [560, 676, .38], [660, 734, .5], [790, 682, .38], [930, 728, .5]]

/** Lamps hung along a sagging string, row by row. */
const LIGHTS = [0, 1, 2].map(row => {
  const from = 380 + row * 34, sag = 446 + row * 30, to = from
  return {
    path: `M-10 ${from}Q240 ${sag} 490 ${to}`,
    lamps: Array.from({ length: 15 }, (_, i) => {
      const p = (i + .5) / 15
      return [Math.round(-10 + 500 * p), Math.round((1 - p) ** 2 * from + 2 * p * (1 - p) * sag + p * p * to) + 3]
    }),
  }
})

function River({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 480 860" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="gs-sky" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="560"><stop offset="0" className="gs-sky-1" /><stop offset=".6" className="gs-sky-2" /><stop offset="1" className="gs-sky-3" /></linearGradient>
      <linearGradient id="gs-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="gs-water-1" /><stop offset="1" className="gs-water-2" /></linearGradient>
    </defs>
    <rect x="-1500" y="-900" width="3480" height="1460" fill="url(#gs-sky)" />
    <g className="gs-stars">{STARS.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}</g>
    <path className="gs-moon" transform="translate(105 172) scale(.85)" d="M378 80a34 34 0 1 0 27 45a28 28 0 0 1-27-45Z" />
    <g className="gs-sun"><circle cx="240" cy="452" r="92" fill="#ffd27c" opacity=".4" /><circle cx="240" cy="452" r="60" fill="#ffb54d" /></g>
    <path className="gs-birds" fill="none" strokeWidth="2" strokeLinecap="round" d="M24 330q8-8 14 0q6-8 14 0M62 354q6-6 11 0q5-6 11 0M416 338q7-7 12 0q5-7 12 0" />
    {PANORAMA.map(x => <path key={x} className="gs-far" transform={`translate(${x} 0)`} d="M0 540v-34h34v-16h26v22h30v-30h18v30h40v-14h32v42ZM290 540v-40h26v14h34v-28h20v28h44v-18h30v18h36v26Z" />)}
    <Temple x={108} y={542} size={1.05} /><Temple x={392} y={542} size={.82} /><Temple x={-130} y={542} size={.78} /><Temple x={632} y={542} size={1.1} /><Temple x={-372} y={542} size={1.15} /><Temple x={880} y={542} size={.85} />
    <g className="gs-lights">{[-1000, -500, 0, 500, 1000].flatMap(x => LIGHTS.map(row => <g key={x + row.path} transform={`translate(${x} 0)`}><path d={row.path} fill="none" strokeWidth="1" />{row.lamps.map(([x, y]) => <circle key={x} cx={x} cy={y} r="3" />)}</g>))}</g>
    <rect x="-1500" y="540" width="3480" height="320" fill="url(#gs-water)" />
    <g className="gs-ripples" strokeLinecap="round">{Array.from({ length: 20 }, (_, i) => <path key={i} d={`M${150 + (i * 53) % 150} ${552 + i * 9}h${24 + (i * 17) % 46}`} strokeWidth="2.4" />)}{Array.from({ length: 46 }, (_, i) => <path key={i} d={`M${((i * 331) % 1900) - 720} ${556 + (i * 47) % 200}h${18 + (i * 17) % 40}`} strokeWidth="1.6" />)}</g>
    <g className="gs-boat">
      <path d="M176 642C172 596 206 584 240 584S306 596 304 640Z" fill="#c9973f" /><path d="M190 641C188 606 214 594 240 594S292 606 290 640Z" fill="#6d2430" />
      <path d="M222 650c0-20 5-31 13-31s12 11 12 31Z" fill="#e2b23e" /><circle cx="235" cy="611" r="7.5" fill="#d79c78" /><path d="M227 611c0-13 17-13 16 0c-4-5-12-5-16 0Z" fill="#f5efe2" />
      <path d="M245 650c0-20 5-30 13-30s13 10 14 30Z" fill="#d8323f" /><circle cx="257" cy="612" r="7.5" fill="#d79c78" /><path d="M249 622c-3-24 21-22 18-1c-1-12-12-14-18 1Z" fill="#b01f30" />
      <path d="M120 628C170 654 310 654 366 620C350 664 320 676 242 676S140 664 120 628Z" fill="#4a2417" /><path d="M120 628C170 654 310 654 366 620L362 630C310 662 172 662 124 636Z" fill="#b4602f" />
      <path d="M340 630L404 712" stroke="#8a5f22" strokeWidth="4" strokeLinecap="round" /><Diya x={150} y={636} size={.4} /><Diya x={332} y={633} size={.4} />
    </g>
    {FLOATING.map(([x, y, size], i) => <g className="gs-float" key={i} style={{ animationDelay: `${-i * .9}s` }}><Diya x={x} y={y} size={size} /></g>)}
    <path className="gs-step-1" d="M-1500 772H1980V800H-1500Z" /><path className="gs-step-2" d="M-1500 800H1980V830H-1500Z" /><path className="gs-step-3" d="M-1500 830H1980V862H-1500Z" />
    {Array.from({ length: 27 }, (_, i) => i * 68 - 644).map(x => <Diya key={x} x={x} y={792} size={.55} />)}
  </svg>
}

function LightTheLamp({ names, t, onDone }: { names: string; t: typeof copy.en; onDone: () => void }) {
  const { playing, start } = useOpening(3000, onDone)
  return <section className="gs-opening" data-opening={playing}>
    <div className="gs-glow" aria-hidden="true" />
    <p className="gs-dark-line">{t.dark}</p>
    <strong className="gs-opening-names">{names}</strong>
    <svg className="gs-lamp" viewBox="-60 -70 120 100" aria-hidden="true" focusable="false"><Diya size={2} /></svg>
    <div className="gs-opening-actions">
      <button type="button" className="gs-btn gs-btn-fill" onClick={start} disabled={playing}>{t.light}</button>
      <button type="button" className="gs-btn" onClick={onDone}>{t.skip}</button>
    </div>
  </section>
}

/** Shows when in the day an event happens: the sun travels the arc from 5 to 18, the moon takes over after that. */
function SkyArc({ hour }: { hour: number }) {
  const night = hour < 5 || hour >= 18
  const p = night ? ((hour + 6) % 24) / 11 : (hour - 5) / 13
  const angle = Math.PI * (1 - Math.min(.92, Math.max(.08, p)))
  const x = Math.round(150 + Math.cos(angle) * 124), y = Math.round(84 - Math.sin(angle) * 62)
  return <svg className="gs-arc" data-night={night} viewBox="0 0 300 96" aria-hidden="true" focusable="false">
    <path d="M26 84A124 62 0 0 1 274 84" fill="none" strokeWidth="1.5" strokeDasharray="2 6" strokeLinecap="round" /><path d="M8 85H292" strokeWidth="1.5" />
    {night ? <path d={`M${x + 3} ${y - 11}a11 11 0 1 0 8 15a9 9 0 0 1-8-15Z`} fill="#fdf1cf" stroke="none" /> : <><circle cx={x} cy={y} r="17" fill="#ffcf70" opacity=".4" stroke="none" /><circle cx={x} cy={y} r="10" fill="#ffb13d" stroke="none" /></>}
  </svg>
}

export default function GangaSandhya({ data }: { data: InvitationData }) {
  const t = copy[data.language] ?? copy.en
  const [opened, setOpened] = useState(false)
  const [night, setNight] = useState(true)
  const root = useRef<HTMLElement>(null)
  const finish = useCallback(() => setOpened(true), [])
  useScrollReveal(root, opened)
  useEffect(() => { if (opened) root.current?.querySelector<HTMLElement>('.gs-hero')?.focus({ preventScroll: true }) }, [opened])

  const has = (section: string) => data.sections.includes(section)
  const detail = detailReader(data)
  const first = data.groomName || data.names
  const second = data.brideName
  const wedding = mainEvent(data.events)
  const when = wedding && formatWhen(wedding.startsAt, data.language, data.timezone)
  const countdown = useCountdown(has('countdown') ? wedding?.startsAt : undefined)
  const days = has('events') ? groupByDay(data.events, data.timezone) : []
  const gallery = has('gallery') ? data.gallery : []
  const contact = data.guestDetails.find(field => field.key === 'contact')
  const otherDetails = data.guestDetails.filter(field => !PRIVATE_FIELDS.includes(field.key))

  return <main ref={root} className="gs-site" data-scene={night ? 'night' : 'day'}>
    <link rel="stylesheet" href={FONTS} precedence="default" />
    <svg className="gs-defs" width="0" height="0" aria-hidden="true"><radialGradient id="gs-halo"><stop offset="0" stopColor="#ffd27a" /><stop offset=".45" stopColor="#ffb347" stopOpacity=".5" /><stop offset="1" stopColor="#ff9a2e" stopOpacity="0" /></radialGradient></svg>
    {!opened ? <LightTheLamp names={data.names} t={t} onDone={finish} /> : <>
      {has('music') && <MusicButton url={data.musicUrl} />}
      <div className="gs-switch" role="group" aria-label={t.mode}>
        <button type="button" aria-pressed={!night} onClick={() => setNight(false)}>{t.day}</button>
        <button type="button" aria-pressed={night} onClick={() => setNight(true)}>{t.night}</button>
      </div>
      <header className="gs-hero" tabIndex={-1}>
        <River className="gs-river" />
        <div className="gs-hero-copy">
          <p>{t.hero}</p>
          <h1>{second ? <><span>{first}</span><em>{t.weds}</em><span>{second}</span></> : data.names}</h1>
          {when?.short && <p className="gs-hero-date">{when.short}{wedding?.venue && <><br />{wedding.venue}</>}</p>}
        </div>
      </header>

      <section className="gs-section" data-reveal>
        <h2>{t.families}</h2>
        <div className="gs-families">
          <div><strong>{first}</strong>{detail('family-first') && <p>{detail('family-first')}</p>}</div>
          {second && <div><strong>{second}</strong>{detail('family-second') && <p>{detail('family-second')}</p>}</div>}
        </div>
        <p className="gs-invite">{t.invite}</p>
      </section>

      {countdown && <section className="gs-section gs-countdown" data-reveal>
        <h2>{t.countdown}</h2>
        <div role="timer" aria-live="off">{countdown.map((value, i) => <div key={t.units[i]}>
          <svg viewBox="-38 -54 76 70" aria-hidden="true"><Diya /></svg><b>{twoDigits(value, data.language)}</b><span>{t.units[i]}</span></div>)}</div>
      </section>}

      {days.length > 0 && <section className="gs-section gs-events">
        <h2 data-reveal>{t.events}</h2>
        {days.map((events, dayIndex) => <div className="gs-day" key={events[0].id}>
          <p className="gs-day-head" data-reveal><b>{t.dayOf(twoDigits(dayIndex + 1, data.language).replace(/^[0০०]/, ''))}</b>{formatWhen(events[0].startsAt, data.language, data.timezone).day}</p>
          {events.map(event => {
            const calendar = calendarUrl(event, data.names)
            return <article className="gs-event" key={event.id} data-reveal>
              <SkyArc hour={hourOf(new Date(event.startsAt), data.timezone)} />
              <div className="gs-event-body">
                <CeremonyIcon name={event.title} className="gs-event-icon" />
                <div>
                  <h3>{event.title}</h3>
                  <p className="gs-time">{formatWhen(event.startsAt, data.language, data.timezone).time}</p>
                  {event.venue && <p>{event.venue}</p>}
                  {event.address && <p className="gs-soft">{event.address}</p>}
                  <div className="gs-links">
                    {event.mapUrl && <a href={event.mapUrl} target="_blank" rel="noreferrer">{t.directions}</a>}
                    {calendar && <a href={calendar} target="_blank" rel="noreferrer">{t.calendar}</a>}
                  </div>
                </div>
              </div>
            </article>
          })}
        </div>)}
      </section>}

      {has('story') && data.story && <section className="gs-section gs-story" data-reveal><h2>{t.story}</h2><p>{data.story}</p></section>}

      {gallery.length > 0 && <section className="gs-section" data-reveal><h2>{t.gallery}</h2>
        <div className="gs-gallery">{gallery.map((src, index) => <figure key={src + index}><img src={src} alt="" loading="lazy" /></figure>)}</div></section>}

      {wedding?.venue && <section className="gs-section gs-venue" data-reveal><h2>{t.venue}</h2><p>{wedding.venue}</p>
        {wedding.mapUrl && <a className="gs-btn gs-btn-fill" href={wedding.mapUrl} target="_blank" rel="noreferrer">{t.maps}</a>}</section>}

      {has('family') && data.welcomeMessage && <section className="gs-section gs-story" data-reveal><h2>{t.note}</h2><p>{data.welcomeMessage}</p></section>}

      {otherDetails.length > 0 && <section className="gs-section" data-reveal><h2>{t.details}</h2><dl className="gs-details">{otherDetails.map(field => <div key={field.key}><dt>{field.label}</dt><dd>{field.value}</dd></div>)}</dl></section>}

      {data.rsvpEnabled && <section className="gs-section gs-rsvp" data-reveal><h2>{t.rsvp}</h2>{data.rsvp}</section>}

      <footer className="gs-footer">
        {contact?.value && <p className="gs-contact"><b>{contact.label}</b>{contact.value}</p>}
        <svg className="gs-footer-lamp" viewBox="-60 -90 120 115" aria-hidden="true"><Diya size={1.6} /></svg>
        <p>{t.closing}</p><strong>{data.names}</strong>
      </footer>
    </>}
  </main>
}
