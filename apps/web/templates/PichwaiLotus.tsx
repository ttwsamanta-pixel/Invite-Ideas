'use client'

import { useEffect, useRef, useState } from 'react'
import type { InvitationData } from './adapter'
import { MusicButton, useReveal } from './InvitationPrimitives'
import { Divider, LotusMark, LotusPond, Toran } from './pichwai-art'
import './pichwai-lotus.css'

const FONTS = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Jost:wght@300;400;500&family=Pinyon+Script&display=swap'

const copy = {
  en: {
    families: 'Together with their families', request: 'request the honour of your presence at their wedding', save: 'Save the date',
    welcome: 'A note for you', story: 'Our story', storyLead: 'How it began', events: 'The festivities', eventsLead: 'Join us for every moment',
    countdown: 'Counting down to forever', units: ['Days', 'Hours', 'Minutes', 'Seconds'], gallery: 'Moments we treasure', galleryLead: 'Gallery',
    venue: 'The venue', maps: 'Open in Maps', directions: 'Directions', calendar: 'Add to calendar', details: 'For our guests', rsvp: 'Kindly respond',
    rsvpLead: 'We would love to know if you can join us', closing: 'With love and blessings', close: 'Close', photo: 'Photo', of: 'of', scroll: 'Scroll',
  },
  bn: {
    families: 'পরিবারের আশীর্বাদ নিয়ে', request: 'আমাদের বিবাহে আপনার উপস্থিতি একান্ত কাম্য', save: 'তারিখটি মনে রাখবেন',
    welcome: 'আপনার জন্য', story: 'আমাদের গল্প', storyLead: 'যেভাবে শুরু', events: 'অনুষ্ঠানসূচি', eventsLead: 'প্রতিটি মুহূর্তে আপনাকে চাই',
    countdown: 'শুভক্ষণের অপেক্ষায়', units: ['দিন', 'ঘণ্টা', 'মিনিট', 'সেকেন্ড'], gallery: 'প্রিয় মুহূর্তগুলি', galleryLead: 'গ্যালারি',
    venue: 'অনুষ্ঠানস্থল', maps: 'ম্যাপে দেখুন', directions: 'পথনির্দেশ', calendar: 'ক্যালেন্ডারে যোগ করুন', details: 'অতিথিদের জন্য', rsvp: 'উপস্থিতি জানান',
    rsvpLead: 'আপনি আসছেন কিনা জানালে খুশি হব', closing: 'ভালোবাসা ও শুভেচ্ছা সহ', close: 'বন্ধ করুন', photo: 'ছবি', of: '/', scroll: 'নিচে দেখুন',
  },
  hi: {
    families: 'अपने परिवारों के आशीर्वाद से', request: 'अपने विवाह में आपकी उपस्थिति की कामना करते हैं', save: 'तारीख़ याद रखें',
    welcome: 'आपके लिए', story: 'हमारी कहानी', storyLead: 'कैसे शुरू हुआ', events: 'समारोह', eventsLead: 'हर पल में आपका साथ चाहिए',
    countdown: 'शुभ घड़ी की प्रतीक्षा', units: ['दिन', 'घंटे', 'मिनट', 'सेकंड'], gallery: 'यादगार पल', galleryLead: 'तस्वीरें',
    venue: 'स्थान', maps: 'मैप में देखें', directions: 'रास्ता देखें', calendar: 'कैलेंडर में जोड़ें', details: 'मेहमानों के लिए', rsvp: 'उपस्थिति बताएं',
    rsvpLead: 'आप आ पाएंगे या नहीं, हमें ज़रूर बताएं', closing: 'प्रेम और आशीर्वाद सहित', close: 'बंद करें', photo: 'तस्वीर', of: '/', scroll: 'नीचे देखें',
  },
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX']

function initial(name: string) {
  return Array.from(name.trim())[0]?.toLocaleUpperCase() ?? ''
}

function calendarUrl(event: InvitationData['events'][number]) {
  const start = new Date(event.startsAt)
  if (Number.isNaN(start.getTime())) return undefined
  const stamp = (date: Date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const end = new Date(start.getTime() + 3 * 3_600_000)
  const params = new URLSearchParams({ action: 'TEMPLATE', text: event.title, dates: stamp(start) + '/' + stamp(end) })
  const location = [event.venue, event.address].filter(Boolean).join(', ')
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

function Lightbox({ images, index, onClose, onMove, t }: { images: string[]; index: number; onClose: () => void; onMove: (step: number) => void; t: typeof copy.en }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    if (element && !element.open) element.showModal()
  }, [])
  return <dialog ref={dialog} className="pl-lightbox" aria-label={`${t.photo} ${index + 1} ${t.of} ${images.length}`} onClose={onClose}
    onClick={event => { if (event.target === event.currentTarget) dialog.current?.close() }}
    onKeyDown={event => { if (event.key === 'ArrowRight') onMove(1); if (event.key === 'ArrowLeft') onMove(-1) }}>
    <img src={images[index]} alt="" />
    <div className="pl-lightbox-bar">
      {images.length > 1 && <button type="button" aria-label="Previous" onClick={() => onMove(-1)}>‹</button>}
      <span>{index + 1} {t.of} {images.length}</span>
      {images.length > 1 && <button type="button" aria-label="Next" onClick={() => onMove(1)}>›</button>}
      <button type="button" className="pl-lightbox-close" onClick={() => dialog.current?.close()}>{t.close}</button>
    </div>
  </dialog>
}

export default function PichwaiLotus({ data }: { data: InvitationData }) {
  useReveal()
  const t = copy[data.language] ?? copy.en
  const sections = data.sections
  const countdown = useCountdown(sections.includes('countdown') ? data.countdownAt : undefined)
  const [photo, setPhoto] = useState<number>()
  const first = data.groomName || data.names
  const second = data.brideName
  const monogram = [initial(first), initial(second || '')].filter(Boolean)
  const hashtag = second ? '#' + [first, 'Weds', second].map(part => part.replace(/[^\p{L}\p{N}]/gu, '')).join('') : ''
  const gallery = sections.includes('gallery') ? data.gallery : []
  const portrait = gallery[0]
  const ribbon = [t.save, data.date, data.venue].filter(Boolean) as string[]
  const showEvents = sections.includes('events') && data.events.length > 0

  return <main className="pl-site">
    <link rel="stylesheet" href={FONTS} precedence="default" />
    {sections.includes('music') && <MusicButton url={data.musicUrl} />}

    <header className="pl-hero">
      <div className="pl-hero-petals" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</div>
      <div className="pl-arch">
        <Toran className="pl-toran" />
        <div className="pl-arch-copy">
          {monogram.length > 0 && <div className="pl-monogram" aria-hidden="true">
            <span>{monogram[0]}</span>{monogram[1] && <><em /><span>{monogram[1]}</span></>}
          </div>}
          <p className="pl-kicker">{t.families}</p>
          <h1 className="pl-names">
            {second ? <><span>{first}</span><span className="pl-amp" aria-hidden="true">&amp;</span><span className="pl-sr"> &amp; </span><span>{second}</span></> : <span>{data.names}</span>}
          </h1>
          <p className="pl-request">{t.request}</p>
          {data.date && <p className="pl-date"><span>{data.date}</span>{data.venue && <span>{data.venue}</span>}</p>}
        </div>
        <LotusPond id="pl-hero" className="pl-pond" />
      </div>
      <a className="pl-scroll" href="#pl-content">{t.scroll}<span aria-hidden="true" /></a>
    </header>

    {ribbon.length > 1 && <div className="pl-ribbon" aria-label={ribbon.join(', ')}>
      <div aria-hidden="true">{Array.from({ length: 4 }, (_, i) => <span key={i}>{ribbon.map(item => <b key={item}>{item}<i>✿</i></b>)}</span>)}</div>
    </div>}

    <div id="pl-content">
      {sections.includes('family') && data.welcomeMessage && <section className="pl-section pl-welcome" data-reveal>
        <p className="pl-eyebrow">{t.welcome}</p>
        <blockquote>{data.welcomeMessage}</blockquote>
        <Divider id="pl-welcome" />
      </section>}

      {sections.includes('story') && data.story && <section className="pl-section pl-story" data-reveal>
        <figure className="pl-portrait">
          {portrait ? <img src={portrait} alt="" loading="lazy" /> : <div className="pl-portrait-art"><LotusMark id="pl-portrait" /></div>}
        </figure>
        <div>
          <p className="pl-eyebrow">{t.storyLead}</p>
          <h2>{t.story}</h2>
          <p className="pl-story-text">{data.story}</p>
          {second && <p className="pl-signature">{first} &amp; {second}</p>}
        </div>
      </section>}

      {showEvents && <section className="pl-section pl-events" data-reveal>
        <p className="pl-eyebrow">{t.eventsLead}</p>
        <h2>{t.events}</h2>
        <div className="pl-event-grid">
          {data.events.map((event, index) => {
            const calendar = calendarUrl(event)
            return <article className="pl-event" key={event.id}>
              <span className="pl-event-number">{ROMAN[index] ?? index + 1}</span>
              <LotusMark id={'pl-event-' + index} className="pl-event-mark" />
              <h3>{event.title}</h3>
              <p className="pl-event-when">{event.date}<br />{event.time}</p>
              {event.venue && <p className="pl-event-venue">{event.venue}</p>}
              {event.address && <p className="pl-event-address">{event.address}</p>}
              <div className="pl-event-links">
                {event.mapUrl && <a href={event.mapUrl} target="_blank" rel="noreferrer">{t.directions}</a>}
                {calendar && <a href={calendar} target="_blank" rel="noreferrer">{t.calendar}</a>}
              </div>
            </article>
          })}
        </div>
      </section>}

      {countdown && <section className="pl-countdown" aria-label={t.countdown} data-reveal>
        <p className="pl-eyebrow">{t.countdown}</p>
        <div className="pl-count-grid" role="timer" aria-live="off">
          {countdown.map((value, index) => <div key={t.units[index]}><b>{String(value).padStart(2, '0')}</b><span>{t.units[index]}</span></div>)}
        </div>
      </section>}

      {gallery.length > 0 && <section className="pl-section pl-gallery" data-reveal>
        <p className="pl-eyebrow">{t.galleryLead}</p>
        <h2>{t.gallery}</h2>
        <div className="pl-gallery-grid">
          {gallery.map((src, index) => <button type="button" className="pl-photo" key={src + index} aria-label={`${t.photo} ${index + 1} ${t.of} ${gallery.length}`} onClick={() => setPhoto(index)}>
            <img src={src} alt="" loading="lazy" />
          </button>)}
        </div>
      </section>}

      {showEvents && data.venue && <section className="pl-section pl-venue" data-reveal>
        <div className="pl-venue-card">
          <p className="pl-eyebrow">{t.venue}</p>
          <h2>{data.venue}</h2>
          {data.address && <p>{data.address}</p>}
          {data.mapUrl && <a className="pl-button" href={data.mapUrl} target="_blank" rel="noreferrer">{t.maps}</a>}
        </div>
      </section>}

      {data.guestDetails.length > 0 && <section className="pl-section pl-details" data-reveal>
        <p className="pl-eyebrow">{t.details}</p>
        <dl>{data.guestDetails.map(field => <div key={field.key}><dt>{field.label}</dt><dd>{field.value}</dd></div>)}</dl>
      </section>}

      {data.rsvpEnabled && <section className="pl-section pl-rsvp" data-reveal>
        <p className="pl-eyebrow">{t.rsvpLead}</p>
        <h2>{t.rsvp}</h2>
        {data.rsvp}
      </section>}
    </div>

    <footer className="pl-footer">
      <LotusPond id="pl-footer" className="pl-footer-pond" />
      <p className="pl-eyebrow">{t.closing}</p>
      <p className="pl-footer-names">{data.names}</p>
      {hashtag && <p className="pl-hashtag">{hashtag}</p>}
    </footer>

    {photo !== undefined && gallery[photo] && <Lightbox images={gallery} index={photo} t={t} onClose={() => setPhoto(undefined)}
      onMove={step => setPhoto(current => ((current ?? 0) + step + gallery.length) % gallery.length)} />}
  </main>
}
