// Original SVG artwork for the Gantchhora template: alpona medallions, the red-and-white wedding
// thread that ties itself into a knot, and line icons for each Bengali ceremony.

const PETAL = 'M0 0C-6-10-6-22 0-30C6-22 6-10 0 0Z'

/** Circular alpona built from rings of petals and dots, drawn around the origin in a 200-unit box. */
export function Alpona({ className, tone = 'red' }: { className?: string; tone?: 'red' | 'white' }) {
  const ink = tone === 'red' ? '#a3172b' : '#fffaf0'
  const soft = tone === 'red' ? '#d9a05b' : '#f4d9a8'
  return <svg className={className} viewBox="-100 -100 200 200" aria-hidden="true" focusable="false">
    <circle r="96" fill="none" stroke={ink} strokeWidth="1.2" strokeDasharray="1 5" strokeLinecap="round" />
    <circle r="88" fill="none" stroke={ink} strokeWidth="1.5" />
    {Array.from({ length: 24 }, (_, i) => <path key={'o' + i} d={PETAL} transform={`rotate(${i * 15}) translate(0 -58) scale(.9)`} fill="none" stroke={ink} strokeWidth="1.4" />)}
    {Array.from({ length: 24 }, (_, i) => <circle key={'d' + i} r="2.4" transform={`rotate(${i * 15 + 7.5}) translate(0 -80)`} fill={soft} />)}
    <circle r="52" fill="none" stroke={ink} strokeWidth="1.2" />
    {Array.from({ length: 12 }, (_, i) => <path key={'m' + i} d={PETAL} transform={`rotate(${i * 30}) translate(0 -18) scale(1.05)`} fill={i % 2 ? soft : 'none'} stroke={ink} strokeWidth="1.4" />)}
    {Array.from({ length: 12 }, (_, i) => <circle key={'s' + i} r="1.8" transform={`rotate(${i * 30 + 15}) translate(0 -44)`} fill={ink} />)}
    <circle r="12" fill="none" stroke={ink} strokeWidth="1.4" />
    <circle r="5" fill={ink} />
  </svg>
}

/** Quarter alpona used in card corners. */
export function AlponaCorner({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 80 80" aria-hidden="true" focusable="false">
    <path d="M2 78V30C2 14 14 2 30 2H78" fill="none" stroke="#a3172b" strokeWidth="1.4" />
    <path d="M10 78V34C10 20 20 10 34 10H78" fill="none" stroke="#d9a05b" strokeWidth="1" strokeDasharray="1 4" strokeLinecap="round" />
    {[0, 30, 60, 90].map(angle => <path key={angle} d={PETAL} transform={`translate(10 10) rotate(${angle + 135}) translate(0 -6) scale(.55)`} fill="#a3172b" />)}
    <circle cx="10" cy="10" r="3" fill="#d9a05b" />
  </svg>
}

/** The thread loops once into a knot. Draws itself when its parent gains .is-visible. */
const THREAD = 'M0 40H150C176 40 192 22 184 10C176-2 158 4 160 20C162 36 186 50 206 44C226 38 222 18 206 16C192 14 188 34 204 40C216 44 236 40 250 40H400'

export function ThreadKnot({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 -6 400 64" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
    <path className="gc-thread-red" d={THREAD} pathLength={1} fill="none" stroke="#a3172b" strokeWidth="3" strokeLinecap="round" />
    <path className="gc-thread-white" d={THREAD} pathLength={1} fill="none" stroke="#fffaf0" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
}

const iconProps = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }

const ICONS: Record<string, React.ReactNode> = {
  // Turmeric bowl with a betel leaf.
  holud: <g {...iconProps}><path d="M10 34h44c-2 12-11 18-22 18S12 46 10 34Z" /><path d="M16 34c3-7 9-10 16-10s13 3 16 10" fill="#e0a526" fillOpacity=".35" /><path d="M44 22c6-10 14-12 16-10s-2 12-12 14" /><path d="M46 22l10-8" /><path d="M22 56h20" /></g>,
  // Mehendi cone with a swirl.
  mehendi: <g {...iconProps}><path d="M20 12l26 26-8 8-26-26c-2-2-2-6 0-8s6-2 8 0Z" /><path d="M38 46l8 12 4-4-4-8" /><path d="M26 22c4-2 8 2 6 6s-8 2-6-2" /><circle cx="50" cy="16" r="2" /><circle cx="56" cy="24" r="1.4" /></g>,
  // Pen over a signed register.
  akd: <g {...iconProps}><rect x="10" y="20" width="34" height="34" rx="3" /><path d="M16 30h20M16 38h14M16 46c4-4 8 2 12-2" /><path d="M42 40l14-26 4 2-12 26-6 4Z" /></g>,
  // Mangal kalash with mango leaves.
  bibaho: <g {...iconProps}><path d="M22 30h20M24 30c-8 6-8 20 0 24h16c8-4 8-18 0-24" /><path d="M26 54h12v4H26z" /><path d="M32 30c-6-6-14-6-18-2 6 2 12 4 18 2Zm0 0c6-6 14-6 18-2-6 2-12 4-18 2Z" /><circle cx="32" cy="20" r="7" fill="#e0a526" fillOpacity=".35" /><path d="M24 42h16" /></g>,
  // Hanging lanterns for the reception.
  reception: <g {...iconProps}><path d="M6 10c16 8 36 8 52 0" /><path d="M18 14v6M32 16v8M46 14v6" /><path d="M14 20h8l2 10c0 4-12 4-12 0Z" /><path d="M28 24h8l2 12c0 5-12 5-12 0Z" fill="#e0a526" fillOpacity=".35" /><path d="M42 20h8l2 10c0 4-12 4-12 0Z" /></g>,
  // Rice on a banana leaf.
  boubhat: <g {...iconProps}><path d="M6 44c10-14 42-18 52-8-8 12-40 18-52 8Z" /><path d="M8 44c14-4 32-8 48-8" /><path d="M24 34c0-8 6-12 10-12s10 4 10 12" fill="#fffaf0" /><circle cx="48" cy="28" r="4" /></g>,
  // Paddy and durba grass for blessings.
  ashirbad: <g {...iconProps}><path d="M32 58V20" /><path d="M32 22c-6-4-8-10-6-14 4 2 6 8 6 14Zm0 8c6-4 8-10 6-14-4 2-6 8-6 14Zm0 8c-6-4-8-10-6-14 4 2 6 8 6 14Zm0 8c6-4 8-10 6-14-4 2-6 8-6 14Z" /><path d="M20 58c4-10 8-14 12-16M44 58c-4-10-8-14-12-16" /></g>,
  // Music and dance.
  sangeet: <g {...iconProps}><path d="M24 46V16l24-6v30" /><circle cx="18" cy="46" r="6" /><circle cx="42" cy="40" r="6" /><path d="M24 24l24-6" /></g>,
  flower: <g {...iconProps}>{[0, 72, 144, 216, 288].map(angle => <path key={angle} d="M32 32c-6-6-6-16 0-20 6 4 6 14 0 20Z" transform={`rotate(${angle} 32 32)`} />)}<circle cx="32" cy="32" r="4" fill="#e0a526" /></g>,
}

const MATCHERS: [RegExp, string][] = [
  [/hol[ou]d|haldi|হলুদ|हल्दी/iu, 'holud'],
  [/meh(?:e|a)?n?di|মেহেদি|মেহেন্দি|मेहंदी/iu, 'mehendi'],
  [/\b(?:akd|akad|aqd|nikah|kabin)\b|আকদ|আক্দ|নিকাহ|কাবিন/iu, 'akd'],
  [/bou ?bhat|boubhat|বৌভাত|বউভাত/iu, 'boubhat'],
  [/bibaho|biye|vivah|wedding|pheras?|বিবাহ|বিয়ে|विवाह|शादी/iu, 'bibaho'],
  [/reception|walima|valima|রিসেপশন|ওয়ালিমা|स्वागत/iu, 'reception'],
  [/ashirb[a]?d|ashirwad|আশীর্বাদ|आशीर्वाद/iu, 'ashirbad'],
  [/sangeet|gaan|সঙ্গীত|संगीत/iu, 'sangeet'],
]

export function CeremonyIcon({ name, className }: { name: string; className?: string }) {
  const key = MATCHERS.find(([pattern]) => pattern.test(name))?.[1] ?? 'flower'
  return <svg className={className} viewBox="0 0 64 64" aria-hidden="true" focusable="false">{ICONS[key]}</svg>
}
