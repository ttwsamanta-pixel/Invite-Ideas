// Hand-built SVG artwork for the Pichwai Lotus template: lotus blooms, pond leaves and a marigold toran.
// Every motif is drawn around its own origin so it can be placed with a transform.

const PETAL = 'M0 0C-9-14-10-31 0-44C10-31 9-14 0 0Z'

export function Lotus({ x, y, scale = 1, id }: { x: number; y: number; scale?: number; id: string }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>
    {[-72, -48, 48, 72].map(angle => <path key={angle} d={PETAL} transform={`rotate(${angle})`} fill={`url(#${id}-back)`} />)}
    {[-26, 26].map(angle => <path key={angle} d={PETAL} transform={`rotate(${angle}) scale(1.04)`} fill={`url(#${id}-petal)`} />)}
    <path d={PETAL} transform="scale(1.12)" fill={`url(#${id}-petal)`} />
    {[-14, 14].map(angle => <path key={angle} d={PETAL} transform={`rotate(${angle}) scale(.72)`} fill={`url(#${id}-front)`} opacity=".95" />)}
    <path d="M-22 2C-10 9 10 9 22 2C14 12-14 12-22 2Z" fill="#8fb39b" />
  </g>
}

export function Bud({ x, y, scale = 1, id }: { x: number; y: number; scale?: number; id: string }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <path d="M0 4V60" stroke="#7fa88e" strokeWidth="2" fill="none" />
    <path d="M0 4C-10-8-8-26 0-36C8-26 10-8 0 4Z" fill={`url(#${id}-petal)`} />
    <path d="M0 4C-8 0-12-10-10-18C-4-10 0-4 0 4ZM0 4C8 0 12-10 10-18C4-10 0-4 0 4Z" fill="#9cc2a8" />
  </g>
}

export function Leaf({ x, y, r = 28, tilt = 0, id }: { x: number; y: number; r?: number; tilt?: number; id: string }) {
  // A round pond leaf with a narrow notch, flattened to suggest perspective.
  return <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(1 .42)`}>
    <path d={`M0 0L${r} ${-r * 0.16}A${r} ${r} 0 1 0 ${r} ${r * 0.16}Z`} fill={`url(#${id}-leaf)`} />
    {[30, 90, 150, 210, 270, 330].map(angle => <path key={angle} d={`M0 0L${r * 0.86} 0`} transform={`rotate(${angle})`} stroke="#5f8f76" strokeOpacity=".35" strokeWidth="1.4" />)}
  </g>
}

export function ArtDefs({ id }: { id: string }) {
  return <defs>
    <linearGradient id={`${id}-petal`} x1="0" y1="-44" x2="0" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0" stopColor="#c9566f" /><stop offset=".55" stopColor="#ec9fae" /><stop offset="1" stopColor="#fbe3e2" />
    </linearGradient>
    <linearGradient id={`${id}-back`} x1="0" y1="-44" x2="0" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0" stopColor="#e7a3b0" /><stop offset="1" stopColor="#fdf0ec" />
    </linearGradient>
    <linearGradient id={`${id}-front`} x1="0" y1="-44" x2="0" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0" stopColor="#f6c1c9" /><stop offset="1" stopColor="#fff7f3" />
    </linearGradient>
    <radialGradient id={`${id}-leaf`} cx=".4" cy=".4" r=".7">
      <stop offset="0" stopColor="#cfe6d5" /><stop offset=".7" stopColor="#9fc6ad" /><stop offset="1" stopColor="#7ba98f" />
    </radialGradient>
    <linearGradient id={`${id}-water`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#d9ebe2" stopOpacity="0" /><stop offset=".35" stopColor="#cfe5da" /><stop offset="1" stopColor="#b5d5c5" />
    </linearGradient>
  </defs>
}

/** Lotus pond strip, 400 units wide and 140 tall. */
export function LotusPond({ id, className }: { id: string; className?: string }) {
  return <svg className={className} viewBox="0 0 400 140" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
    <ArtDefs id={id} />
    <rect x="0" y="62" width="400" height="78" fill={`url(#${id}-water)`} />
    {[78, 94, 112, 128].map((y, i) => <path key={y} d={`M${20 + i * 14} ${y}H${380 - i * 14}`} stroke="#fff" strokeOpacity=".7" strokeWidth="1" strokeDasharray={`${18 + i * 4} ${10 + i * 3}`} />)}
    <Leaf x={52} y={104} r={34} tilt={-8} id={id} />
    <Leaf x={346} y={110} r={38} tilt={10} id={id} />
    <Leaf x={140} y={124} r={26} tilt={4} id={id} />
    <Leaf x={262} y={126} r={28} tilt={-6} id={id} />
    <Leaf x={200} y={98} r={22} id={id} />
    <Bud x={96} y={58} scale={.9} id={id} />
    <Bud x={310} y={52} scale={1} id={id} />
    <Lotus x={150} y={96} scale={.95} id={id} />
    <Lotus x={252} y={100} scale={.8} id={id} />
    <Lotus x={200} y={86} scale={1.25} id={id} />
    <Lotus x={30} y={92} scale={.55} id={id} />
    <Lotus x={372} y={96} scale={.6} id={id} />
  </svg>
}

/** Hanging marigold and mango-leaf garland, 400 units wide. */
export function Toran({ className }: { className?: string }) {
  const strands = Array.from({ length: 13 }, (_, i) => 16 + i * 30.6)
  return <svg className={className} viewBox="0 0 400 78" preserveAspectRatio="xMidYMin meet" aria-hidden="true" focusable="false">
    <path d="M0 8Q200 30 400 8" stroke="#b8935a" strokeWidth="1.5" fill="none" />
    {strands.map((x, i) => {
      const sag = 8 + Math.sin((x / 400) * Math.PI) * 11
      const length = i % 2 ? 26 : 42
      return <g key={x} transform={`translate(${x} ${sag})`}>
        <path d={`M0 0V${length}`} stroke="#b8935a" strokeWidth=".8" />
        {Array.from({ length: Math.floor(length / 9) }, (_, k) => <circle key={k} cy={6 + k * 9} r="4.2" fill={k % 2 ? '#f2a541' : '#f7c15f'} />)}
        <path d={`M0 ${length}c-5 6-4 13 0 18c4-5 5-12 0-18Z`} fill={i % 2 ? '#d9879a' : '#8fb39b'} />
        <path d="M0 0c-9 2-14 8-15 15c8-1 13-6 15-15ZM0 0c9 2 14 8 15 15c-8-1-13-6-15-15Z" fill="#7fa88e" />
      </g>
    })}
  </svg>
}

/** A single bloom used for dividers, the monogram and empty photo frames. */
export function LotusMark({ id, className }: { id: string; className?: string }) {
  return <svg className={className} viewBox="-50 -52 100 64" aria-hidden="true" focusable="false">
    <ArtDefs id={id} />
    <Lotus x={0} y={4} id={id} />
  </svg>
}

export function Divider({ id }: { id: string }) {
  return <div className="pl-divider" aria-hidden="true">
    <span /><LotusMark id={id} /><span />
  </div>
}
