'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { InvitationData } from './adapter'
import { calendarUrl, detailReader, formatWhen, mainEvent, twoDigits, useCountdown, useOpening, useScrollReveal } from './invite-kit'
import { artSize, ceremonyOf, languagesOf, NG_ART, splitNames } from './notun-golpo-ceremonies'
import './notun-golpo.css'

// Notun Golpo ("a new story"): an illustrated couple peeks over a ribboned envelope. Guests tap the wax seal
// to open it, and the invitation continues as one long illustrated page: the announcement, both families,
// a countdown, every ceremony with its own picture, the couple's story, photos, RSVP and a goodbye.

const FONTS = 'https://fonts.googleapis.com/css2?family=Noto+Serif+Bengali:wght@500;600;700&family=Playfair+Display:ital,wght@0,500;0,600;1,500&family=Hind+Siliguri:wght@400;500;600&display=swap'
const ART = NG_ART

type Lang = 'bn' | 'en'

const copy = {
  bn: {
    switch: 'ভাষা', invocation: 'শ্রী শ্রী প্রজাপতয়ে নমঃ', title: 'একটি নতুন গল্প', invite: 'আমাদের জীবনের নতুন অধ্যায়ে\nআপনাকে আমন্ত্রণ',
    seal: 'খাম খুলতে সিলমোহরে ছোঁয়া দিন', letter: 'শুভ বিবাহ', marrying: 'আমরা বিয়ে করছি!',
    families: 'দুই পরিবারের পক্ষ থেকে', son: 'পুত্র', daughter: 'কন্যা',
    familyInvite: 'নতুন জীবনের এই শুভ সূচনায়\nআপনার উপস্থিতি ও আশীর্বাদ একান্ত কাম্য।',
    countdown: 'শুভক্ষণ আসছে', countdownNote: 'ঘড়ির কাঁটা যেন আর এগোয় না!', units: ['দিন', 'ঘণ্টা', 'মিনিট', 'সেকেন্ড'],
    events: 'কবে, কোথায়', invited: (n: string) => `আপনি ${n}টি আয়োজনে আমন্ত্রিত`, map: 'ম্যাপে দেখুন', calendar: 'ক্যালেন্ডারে রাখুন',
    story: 'আমাদের গল্প', gallery: 'টুকরো মুহূর্ত', note: 'দুটি কথা',
    rsvp: 'আসছেন তো?', rsvpNote: 'উত্তরটা লিখে ডাকবাক্সে ফেলে দিন,\nঠিক আমাদের কাছে পৌঁছে যাবে।',
    bye: 'দেখা হবে!', love: 'ভালোবাসা সহ', play: 'গান চালান', pause: 'গান থামান',
  },
  en: {
    switch: 'Language', invocation: 'Shri Shri Prajapataye Namah', title: 'A New Story', invite: 'You are invited to\nthe new chapter of our lives',
    seal: 'Tap the seal to open the envelope', letter: 'Shubho Bibaho', marrying: 'We are getting married!',
    families: 'Together with their families', son: 'Son of', daughter: 'Daughter of',
    familyInvite: 'We would be honoured by your presence\nand blessings as they begin their new life.',
    countdown: 'The big day is coming', countdownNote: 'The clock has never moved this slowly!', units: ['Days', 'Hours', 'Minutes', 'Seconds'],
    events: 'When & Where', invited: (n: string) => n === '1' ? 'You are invited to one celebration' : `You are invited to ${n} celebrations`, map: 'Open map', calendar: 'Add to calendar',
    story: 'Our Story', gallery: 'Little Moments', note: 'A Few Words',
    rsvp: 'Will you come?', rsvpNote: 'Write your reply and drop it in the post box,\nit will find its way to us.',
    bye: 'See you there!', love: 'With love', play: 'Play the song', pause: 'Pause the song',
  },
}

const BENGALI = /[\u0980-\u09ff]/

function Butterfly({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 64 44" aria-hidden="true" focusable="false">
    <g fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M32 12C27 2 13-1 7 5S5 22 14 24C6 27 6 38 14 40S28 33 32 24C36 33 42 42 50 40S58 27 50 24C59 22 63 11 57 5S37 2 32 12Z" />
      <path d="M32 10V40M29 6L25 1M35 6L39 1" />
    </g>
    <g fill="currentColor"><circle cx="17" cy="12" r="2.2" /><circle cx="47" cy="12" r="2.2" /><circle cx="17" cy="32" r="1.8" /><circle cx="47" cy="32" r="1.8" /><circle cx="25" cy="17" r="1.4" /><circle cx="39" cy="17" r="1.4" /></g>
  </svg>
}

function Heart({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 24 22" aria-hidden="true" focusable="false"><path d="M12 20C5 15 2 11 2 7a5 5 0 0 1 10-1a5 5 0 0 1 10 1c0 4-3 8-10 13Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>
}

/** Gold line with a heart, a lotus bud or a scroll in the middle. */
function Rule({ kind, className }: { kind: 'heart' | 'bud' | 'scroll'; className?: string }) {
  const middle = {
    heart: <path d="M60 15C55 11 53 8 53 6a3.5 3.5 0 0 1 7-1a3.5 3.5 0 0 1 7 1c0 2-2 5-7 9Z" fill="none" stroke="#a0142a" strokeWidth="1.6" />,
    bud: <><path d="M60 2C64 7 64 12 60 16C56 12 56 7 60 2Z" fill="#d8a53d" /><path d="M60 16C54 15 50 11 48 7C54 7 58 11 60 16ZM60 16C66 15 70 11 72 7C66 7 62 11 60 16Z" fill="none" stroke="#d8a53d" strokeWidth="1.3" /><path d="M44 12C49 18 55 18 60 16C65 18 71 18 76 12" fill="none" stroke="#d8a53d" strokeWidth="1.2" /></>,
    scroll: <><path d="M60 13C55 6 47 6 46 11C45 16 52 16 52 12M60 13C65 6 73 6 74 11C75 16 68 16 68 12" fill="none" stroke="#d8a53d" strokeWidth="1.5" strokeLinecap="round" /><path d="M60 7C62 10 62 14 60 18C58 14 58 10 60 7Z" fill="#d8a53d" /></>,
  }[kind]
  return <svg className={className} viewBox="0 0 120 20" aria-hidden="true" focusable="false">
    <path d="M2 11H42M78 11H118" stroke="#d8a53d" strokeWidth="1.2" strokeLinecap="round" /><circle cx="2" cy="11" r="1.8" fill="#d8a53d" /><circle cx="118" cy="11" r="1.8" fill="#d8a53d" />
    {middle}
  </svg>
}

function WaxSeal() {
  return <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
    <defs><radialGradient id="ng-wax" cx=".38" cy=".32" r=".75"><stop offset="0" stopColor="#d8283d" /><stop offset=".55" stopColor="#a90f24" /><stop offset="1" stopColor="#6e0614" /></radialGradient></defs>
    <path d="M50 3C58 3 62 8 69 8S83 12 86 20S93 32 94 41S97 56 93 63S90 77 83 83S70 92 62 94S47 98 39 95S24 91 18 85S8 73 6 64S2 49 6 40S11 25 18 18S32 6 40 5S45 3 50 3Z" fill="url(#ng-wax)" />
    <circle cx="50" cy="50" r="33" fill="none" stroke="#7a0717" strokeWidth="2.5" opacity=".7" /><circle cx="50" cy="50" r="29" fill="none" stroke="#e85a6a" strokeWidth="1" opacity=".45" />
    <g fill="none" stroke="#f0c25c" strokeWidth="3" strokeLinejoin="round">
      <path d="M40 66C29 58 24 52 24 45a8 8 0 0 1 16-2a8 8 0 0 1 16 2c0 7-5 13-16 21Z" />
      <path d="M60 70C50 63 46 57 46 51a7.5 7.5 0 0 1 14-2a7.5 7.5 0 0 1 15 2c0 6-5 12-15 19Z" />
    </g>
  </svg>
}

/* ---------- Backgrounds drawn in code ---------- */

/** One white five-petal flower. */
function Blossom({ x, y, r, turn = 0 }: { x: number; y: number; r: number; turn?: number }) {
  return <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${r / 10})`}>
    {[0, 72, 144, 216, 288].map(angle => <ellipse key={angle} cx="0" cy="-6" rx="4.2" ry="6.4" transform={`rotate(${angle})`} fill="#fffdf6" stroke="#e9d6a8" strokeWidth=".8" />)}
    <circle r="2.6" fill="#f2b632" />
  </g>
}

function Leaf({ x, y, turn, size = 1 }: { x: number; y: number; turn: number; size?: number }) {
  return <path d="M0 0C6-5 16-5 22 0C16 5 6 5 0 0Z" transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`} fill="#7fa64a" stroke="#5d8233" strokeWidth=".7" />
}

/** A flowering branch that hangs into the top corner. */
function Vine({ className }: { className?: string }) {
  const sprays: [number, number][] = [[30, 46], [64, 40], [100, 30], [138, 22]]
  return <svg className={className} viewBox="0 0 200 190" aria-hidden="true" focusable="false">
    <path d="M-6 58C30 44 70 40 110 26S170 4 206-4" fill="none" stroke="#8a5a32" strokeWidth="6" strokeLinecap="round" />
    <path d="M-6 70C20 60 40 58 58 52" fill="none" stroke="#8a5a32" strokeWidth="3.5" strokeLinecap="round" />
    {sprays.map(([x, y], i) => <g key={x}>
      <path d={`M${x} ${y}C${x - 3} ${y + 30} ${x + 4} ${y + 60} ${x - 2} ${y + 90 + i * 12}`} fill="none" stroke="#6e8f3a" strokeWidth="1.4" />
      <Leaf x={x} y={y + 10} turn={140} /><Leaf x={x} y={y + 22} turn={30} size={.9} /><Leaf x={x - 1} y={y + 50} turn={150} size={.8} />
      <Blossom x={x - 6} y={y + 18} r={8} turn={i * 20} /><Blossom x={x + 6} y={y + 36} r={7.5} turn={40} />
      <Blossom x={x - 4} y={y + 58} r={7} turn={10} /><Blossom x={x + 2} y={y + 78 + i * 6} r={6} turn={60} />
      {i < 3 && <Blossom x={x - 3} y={y + 96 + i * 12} r={5} turn={25} />}
    </g>)}
    <Leaf x={12} y={54} turn={-30} size={1.2} /><Leaf x={84} y={32} turn={-50} size={1.1} /><Leaf x={120} y={24} turn={20} size={1.1} /><Leaf x={168} y={8} turn={-40} size={1.2} />
  </svg>
}

/** Gold filigree for the lower corners. */
function Filigree({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 120 120" aria-hidden="true" focusable="false">
    <g fill="none" stroke="#e0b44e" strokeWidth="2.2" strokeLinecap="round" opacity=".85">
      <path d="M4 116C4 80 18 54 44 46C64 40 76 54 68 66C62 75 50 70 53 61" />
      <path d="M4 116C30 112 54 100 64 82C72 68 88 66 94 76C99 85 90 93 83 88" />
      <path d="M4 84C10 66 22 58 32 62C40 65 38 76 30 74" />
      <path d="M34 116C46 108 52 96 62 96C72 96 74 108 66 110" />
      <path d="M4 50C8 36 20 30 26 36C31 41 25 48 20 44" opacity=".7" />
      <path d="M70 116C80 110 88 112 92 116" opacity=".7" />
    </g>
    <g fill="#e8c15f" opacity=".8"><circle cx="53" cy="61" r="2.4" /><circle cx="83" cy="88" r="2.4" /><circle cx="30" cy="74" r="2" /><circle cx="66" cy="110" r="2" /></g>
  </svg>
}

/** A white alpana circle on a soft pink-orange haze. */
function Alpana({ className }: { className?: string }) {
  const petals = (count: number, radius: number, rx: number, ry: number) => Array.from({ length: count }, (_, i) =>
    <ellipse key={i} cx="0" cy={-radius} rx={rx} ry={ry} transform={`rotate(${(360 / count) * i})`} />)
  return <svg className={className} viewBox="-130 -70 260 140" aria-hidden="true" focusable="false">
    <defs><radialGradient id="ng-haze"><stop offset="0" stopColor="#f2b48e" stopOpacity=".55" /><stop offset="1" stopColor="#f2b48e" stopOpacity="0" /></radialGradient></defs>
    <ellipse rx="128" ry="66" fill="url(#ng-haze)" />
    <g transform="scale(1 .42)" fill="none" stroke="#fffaf1" strokeWidth="3">
      <circle r="18" /><circle r="34" strokeDasharray="2 6" strokeLinecap="round" /><circle r="96" strokeWidth="2.4" />
      <g fill="#fffaf1" stroke="none">{petals(8, 26, 5, 9)}</g>
      <g>{petals(12, 54, 9, 17)}</g>
      <g fill="#fffaf1" stroke="none">{petals(24, 84, 3.4, 8)}</g>
    </g>
  </svg>
}

function Kalash({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 90 110" aria-hidden="true" focusable="false">
    <g fill="#6f9a3c" stroke="#4e7228" strokeWidth="1">
      <path d="M45 40C36 22 20 14 6 16C18 24 30 34 45 40Z" /><path d="M45 40C54 22 70 14 84 16C72 24 60 34 45 40Z" />
      <path d="M45 40C40 20 44 6 52 0C52 14 50 28 45 40Z" /><path d="M45 40C30 30 14 30 4 36C18 40 32 42 45 40Z" /><path d="M45 40C60 30 76 30 86 36C72 40 58 42 45 40Z" />
    </g>
    <defs><linearGradient id="ng-brass" x1="0" x2="1"><stop offset="0" stopColor="#a8661d" /><stop offset=".45" stopColor="#f0b54a" /><stop offset="1" stopColor="#9c5a17" /></linearGradient></defs>
    <path d="M30 40H60L57 48C76 56 80 76 72 90C66 100 56 104 45 104S24 100 18 90C10 76 14 56 33 48Z" fill="url(#ng-brass)" stroke="#7a4410" strokeWidth="1.4" />
    <path d="M20 70H70M22 80H68" stroke="#7a4410" strokeWidth="1.4" /><path d="M26 74L32 76L38 74L44 76L50 74L56 76L62 74" fill="none" stroke="#fff0c2" strokeWidth="1.2" />
    <circle cx="45" cy="60" r="4" fill="#b3182c" />
  </svg>
}

/** Lines that draw themselves between sections, as if one red thread runs through the page. */
function Thread({ kind }: { kind: 'heart' | 'wave' | 'pulse' }) {
  const path = {
    heart: 'M0 104C110 104 168 106 200 98C172 76 146 56 156 34C166 12 196 16 200 40C204 16 234 12 244 34C254 56 228 76 200 98C232 106 290 104 400 104',
    wave: 'M0 70C50 40 80 96 130 76S190 18 214 40C236 62 204 86 196 64C188 42 236 26 270 46S350 96 400 50',
    pulse: 'M0 70H140L156 70L168 40L182 104L198 18L212 86L224 70H400',
  }[kind]
  return <svg className={'ng-thread ng-thread-' + kind} viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true" focusable="false" data-reveal>
    <path d={path} pathLength={1} />
  </svg>
}

function Envelope({ names, t, onDone, onStart }: { names: string; t: typeof copy.bn; onDone: () => void; onStart: () => void }) {
  const { playing, start } = useOpening(3600, onDone)
  return <section className="ng-stage" data-opening={playing}>
    <div className="ng-envelope">
      <div className="ng-env-inside" />
      <div className="ng-couple"><img src={ART + 'couple.webp'} alt="" width={370} height={463} /></div>
      <div className="ng-letter" aria-hidden="true"><Rule kind="bud" className="ng-rule" /><span>{t.letter}</span><strong>{names}</strong></div>
      <div className="ng-env-pocket">
        <svg className="ng-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path d="M3 36V95Q3 97 5 97H95Q97 97 97 95V36" className="ng-dash" />
          <path d="M3 97L43 61M97 97L57 61" className="ng-fold" />
        </svg>
        <img className="ng-corner ng-corner-bl" src={ART + 'corner.webp'} alt="" />
        <img className="ng-corner ng-corner-br" src={ART + 'corner.webp'} alt="" />
        <p className="ng-invite">{t.invite}</p>
        <Rule kind="scroll" className="ng-rule ng-rule-bottom" />
      </div>
      <div className="ng-env-flap">
        <div className="ng-flap-front">
          <svg className="ng-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <path d="M3 36V5Q3 3 5 3H95Q97 3 97 5V36" className="ng-dash" />
            <path d="M3 37L50 56L97 37" className="ng-dash" />
          </svg>
          <img className="ng-corner ng-corner-tl" src={ART + 'corner.webp'} alt="" />
          <img className="ng-corner ng-corner-tr" src={ART + 'corner.webp'} alt="" />
          <Rule kind="bud" className="ng-rule ng-rule-top" />
          <h1 className="ng-names">{names}</h1>
          <Rule kind="scroll" className="ng-rule ng-rule-names" />
        </div>
        <div className="ng-flap-back" />
      </div>
      <div className="ng-ribbon ng-ribbon-left" /><div className="ng-ribbon ng-ribbon-right" />
      <button type="button" className="ng-seal" onClick={() => { onStart(); start() }} disabled={playing} aria-label={t.seal}><WaxSeal /></button>
    </div>
    <p className="ng-hint" aria-hidden="true">{t.seal}</p>
  </section>
}

/** An illustration from the story. Scene pictures fade softly into the paper at their edges. */
function Art({ name, className = '', width = 370, height = 463 }: { name: string; className?: string; width?: number; height?: number }) {
  return <img className={'ng-art ' + className} src={ART + name + '.webp'} alt="" width={width} height={height} loading="lazy" decoding="async" />
}


export default function NotunGolpo({ data }: { data: InvitationData }) {
  const detail = detailReader(data)
  // The couple chooses Bangla, English, or both; only "both" shows the switch.
  const languages = languagesOf(detail('languages'))
  const [chosen, setLang] = useState<Lang>(data.language === 'en' ? 'en' : 'bn')
  const lang: Lang = languages === 'both' ? chosen : languages
  const song = useRef<HTMLAudioElement>(null)
  const [singing, setSinging] = useState(false)
  const toggleSong = () => { const audio = song.current; if (!audio) return; if (audio.paused) void audio.play().catch(() => setSinging(false)); else audio.pause() }
  // Tapping the seal counts as the guest's permission to play sound, so the song starts with the opening.
  const startSong = () => { const audio = song.current; if (audio?.paused) void audio.play().catch(() => setSinging(false)) }
  const [opened, setOpened] = useState(false)
  const finish = useCallback(() => setOpened(true), [])
  const root = useRef<HTMLElement>(null)
  useScrollReveal(root, opened)
  useEffect(() => { if (opened) window.scrollTo({ top: 0 }) }, [opened])

  const t = copy[lang]
  const has = (section: string) => data.sections.includes(section)
  const inEnglish = (key: string) => (lang === 'en' && detail(key + '-en')) || detail(key)
  // Names are written once in Bengali; an optional English spelling is shown when guests switch to English.
  const names = (lang === 'en' && detail('names-en')) || data.names
  const [groom, bride] = lang === 'en' && detail('names-en') ? splitNames(detail('names-en')) : [data.groomName, data.brideName]
  const wedding = mainEvent(data.events)
  const when = wedding && formatWhen(wedding.startsAt, lang, data.timezone)
  const place = inEnglish('city') || wedding?.venue || ''
  const countdown = useCountdown(has('countdown') ? wedding?.startsAt : undefined)
  const events = has('events') ? [...data.events].sort((a, b) => a.startsAt.localeCompare(b.startsAt)) : []
  const songUrl = has('music') ? data.musicUrl : undefined
  const gallery = has('gallery') ? data.gallery : []
  const number = (value: number) => twoDigits(value, lang).replace(/^[0০](?=.)/, '')
  const groomFamily = inEnglish('groom-family')
  const brideFamily = inEnglish('bride-family')

  return <main ref={root} className={'ng-site ng-lang-' + lang} lang={lang} data-part={opened ? 'story' : 'envelope'}>
    <link rel="stylesheet" href={FONTS} precedence="default" />
    {languages === 'both' && <div className="ng-lang" role="group" aria-label={t.switch}>
      <button type="button" aria-pressed={lang === 'bn'} onClick={() => setLang('bn')} lang="bn">বাং</button>
      <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')} lang="en">EN</button>
    </div>}
    {songUrl && <>
      <audio ref={song} src={songUrl} preload="none" loop onPlay={() => setSinging(true)} onPause={() => setSinging(false)} onError={() => setSinging(false)} />
      {opened && <button type="button" className="ng-sound" aria-pressed={singing} aria-label={singing ? t.pause : t.play} onClick={toggleSong}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />{singing ? <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /> : <path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}</svg>
      </button>}
    </>}

    {!opened ? <>
      <img className="ng-garland" src={ART + 'garland.webp'} alt="" />
      <img className="ng-temple" src={ART + 'temple.webp'} alt="" />
      <header className="ng-head">
        <Butterfly className="ng-butterfly" />
        <p className="ng-invocation"><i aria-hidden="true" />{(lang === 'bn' && detail('invocation')) || t.invocation}<i aria-hidden="true" /></p>
        <p className="ng-title">{t.title}</p>
        <Rule kind="heart" className="ng-rule ng-rule-head" />
      </header>
      <Envelope names={names} t={t} onDone={finish} onStart={startSong} />
      <div className="ng-bottom"><img src={ART + 'bottom.webp'} alt="" /><Heart className="ng-bottom-heart" /></div>
    </> : <div className="ng-story">

      {/* The couple runs in across the courtyard, then the announcement appears. */}
      <section className="ng-scene" tabIndex={-1} ref={node => node?.focus({ preventScroll: true })}>
        <div className="ng-band ng-band-top" aria-hidden="true" />
        <Vine className="ng-vine" />
        <Kalash className="ng-kalash" />
        <Filigree className="ng-filigree ng-filigree-left" /><Filigree className="ng-filigree ng-filigree-right" />
        <Alpana className="ng-alpana" />
        <div className="ng-petals" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
        <div className="ng-band ng-band-bottom" aria-hidden="true" />
        <img className="ng-run" src={ART + 'couple-run.webp'} alt="" width={388} height={439} />
        <div className="ng-announce">
          <h1 className="ng-marrying">{t.marrying}</h1>
          <p className="ng-scene-names">{names}</p>
          {(when?.short || place) && <p className="ng-scene-date">{[when?.short, place].filter(Boolean).join(', ')}</p>}
          {lang === 'bn' && detail('bengali-date') && <p className="ng-scene-bangla">{detail('bengali-date')}</p>}
        </div>
      </section>

      <Thread kind="heart" />

      <section className="ng-section ng-families" data-reveal>
        <Art name="heart-hands" className="ng-art-scene ng-families-art" />
        <div className="ng-card">
          <p className="ng-small">{(lang === 'bn' && detail('invocation')) || t.invocation}</p>
          <h2>{t.families}</h2>
          {groomFamily && <p className="ng-family-line">{lang === 'en' ? `${t.son} ${groomFamily}` : `${groomFamily} ${t.son}`}</p>}
          <p className="ng-person">{groom}</p>
          {bride && <>
            <Rule kind="bud" className="ng-rule ng-card-rule" />
            {brideFamily && <p className="ng-family-line">{lang === 'en' ? `${t.daughter} ${brideFamily}` : `${brideFamily} ${t.daughter}`}</p>}
            <p className="ng-person">{bride}</p>
          </>}
          <p className="ng-family-invite">{t.familyInvite}</p>
        </div>
      </section>

      {countdown && <section className="ng-section ng-countdown" data-reveal>
        <Art name="waiting" className="ng-art-cut" />
        <h2>{t.countdown}</h2>
        <div className="ng-timer" role="timer" aria-live="off">
          {countdown.map((value, i) => <div key={t.units[i]}><b>{twoDigits(value, lang)}</b><span>{t.units[i]}</span></div>)}
        </div>
        <p className="ng-soft">{t.countdownNote}</p>
      </section>}

      {events.length > 0 && <>
        <Thread kind="wave" />
        <section className="ng-section ng-events">
          <header data-reveal>
            <Art name="candle" className="ng-art-scene ng-events-art" width={395} height={433} />
            <h2>{t.events}</h2>
            <p className="ng-soft">{t.invited(number(events.length))}</p>
          </header>
          {events.map((event, index) => {
            const ceremony = ceremonyOf(event.title, index)
            const title = lang === 'en' && ceremony.en && BENGALI.test(event.title) ? ceremony.en : event.title
            const moment = formatWhen(event.startsAt, lang, data.timezone)
            const calendar = calendarUrl(event, names)
            const [width, height] = artSize(ceremony.art)
            return <article className="ng-event" key={event.id} data-reveal>
              <Art name={ceremony.art} className="ng-art-scene" width={width} height={height} />
              <h3>{title}</h3>
              <p className="ng-tagline">{lang === 'en' ? ceremony.line : ceremony.bn}</p>
              <p className="ng-when">{moment.day}</p>
              <p className="ng-time">{moment.time}</p>
              {/* In this template the event description holds the venue's English spelling. */}
              {(lang === 'en' && event.address) || event.venue ? <p className="ng-venue">{(lang === 'en' && event.address) || event.venue}</p> : null}
              {(event.mapUrl || calendar) && <div className="ng-links">
                {event.mapUrl && <a href={event.mapUrl} target="_blank" rel="noreferrer">{t.map}</a>}
                {calendar && <a href={calendar} target="_blank" rel="noreferrer">{t.calendar}</a>}
              </div>}
            </article>
          })}
        </section>
      </>}

      {has('story') && data.story && <>
        <Thread kind="wave" />
        <section className="ng-section ng-story-text" data-reveal>
          <h2>{t.story}</h2>
          <p>{data.story}</p>
          <Art name="tea" className="ng-art-cut" />
        </section>
      </>}

      {gallery.length > 0 && <section className="ng-section ng-gallery" data-reveal>
        <Art name="frame" className="ng-art-cut" width={370} height={456} />
        <h2>{t.gallery}</h2>
        <div className="ng-photos">{gallery.map((src, index) => <figure key={src + index}><img src={src} alt="" loading="lazy" /></figure>)}</div>
      </section>}

      {has('family') && data.welcomeMessage && <section className="ng-section ng-note" data-reveal>
        <Art name="arch" className="ng-art-scene" width={370} height={462} />
        <h2>{t.note}</h2>
        <p>{data.welcomeMessage}</p>
      </section>}

      {data.rsvpEnabled && <>
        <Thread kind="pulse" />
        <section className="ng-section ng-rsvp" data-reveal>
          <Art name="postbox" className="ng-art-cut" />
          <h2>{t.rsvp}</h2>
          <p className="ng-soft ng-pre">{t.rsvpNote}</p>
          {data.rsvp}
        </section>
      </>}

      <Thread kind="heart" />
      <footer className="ng-section ng-goodbye" data-reveal>
        <Art name="cycle" className="ng-art-scene ng-art-round" width={358} height={358} />
        <h2>{t.bye}</h2>
        <p className="ng-soft">{t.love}</p>
        <p className="ng-person">{names}</p>
        <Heart className="ng-bottom-heart" />
      </footer>
    </div>}
  </main>
}
