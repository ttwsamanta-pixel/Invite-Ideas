// Generates the PNG images used in emails (Gmail and Outlook do not show SVG):
//   node --import tsx deploy/email-assets.mts
// Output: apps/web/public/images/email/*.png
import { mkdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { socialNetworks } from '../apps/web/lib/social.tsx'

const require = createRequire(new URL('../apps/api/package.json', import.meta.url))
const sharp = require('sharp') as typeof import('sharp')
const out = new URL('../apps/web/public/images/email/', import.meta.url)
await mkdir(out, { recursive: true })
const png = (svg: string, name: string, width?: number) =>
  sharp(Buffer.from(svg), { density: 300 }).resize(width ? { width } : undefined).png({ compressionLevel: 9 }).toFile(fileURLToPath(new URL(name, out)))

const icon = (inner: string, color: string, size: number, ring = false) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
  ${ring ? `<circle cx="32" cy="32" r="30" fill="none" stroke="${color}" stroke-width="2.5"/>` : ''}
  <g transform="translate(${ring ? 16 : 8} ${ring ? 16 : 8}) scale(${ring ? 1.333 : 2})" fill="none" stroke="${color}" stroke-width="${ring ? 1.9 : 1.8}" stroke-linecap="round" stroke-linejoin="round" color="${color}">${inner}</g>
</svg>`

const leaves = (flip: boolean) => `<g transform="${flip ? 'translate(560 0) scale(-1 1)' : ''} translate(-34 0)">
  <path d="M118 262 C122 228 132 196 158 168" fill="none" stroke="#c9974a" stroke-width="3" stroke-linecap="round"/>
  ${[[121, 246, -60], [126, 226, -50], [134, 206, -40], [145, 188, -30], [157, 172, -20]].map(([x, y, r]) =>
    `<ellipse cx="${x - 11}" cy="${y}" rx="12" ry="5.5" transform="rotate(${r + 20} ${x} ${y})" fill="#d8b068"/><ellipse cx="${x + 11}" cy="${y - 4}" rx="12" ry="5.5" transform="rotate(${r - 20} ${x} ${y})" fill="#e3c27f"/>`).join('')}
</g>`
const sparks = (flip: boolean) => `<g transform="${flip ? 'translate(560 0) scale(-1 1)' : ''} translate(-12 0)" stroke="#d9a341" stroke-width="5" stroke-linecap="round">
  <path d="M196 46 L182 28"/><path d="M176 74 L154 68"/><path d="M182 102 L166 106"/>
</g>`
const hero = `<svg xmlns="http://www.w3.org/2000/svg" width="560" height="300" viewBox="0 0 560 300">
  ${leaves(false)}${leaves(true)}${sparks(false)}${sparks(true)}
  <path d="M150 124 L280 44 L410 124 Z" fill="#9b1c45" stroke="#d9a24a" stroke-width="3" stroke-linejoin="round"/>
  <rect x="180" y="62" width="200" height="150" rx="8" fill="#fffaf2" stroke="#ecdcc4" stroke-width="2"/>
  <circle cx="280" cy="114" r="29" fill="#fff3dc" stroke="#d29a3c" stroke-width="5"/>
  <circle cx="280" cy="114" r="21" fill="none" stroke="#e7bf74" stroke-width="2" stroke-dasharray="3 4"/>
  <path d="M267 114 l9 9 l17 -18" fill="none" stroke="#c8892f" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M150 128 L280 204 L410 128 V262 a8 8 0 0 1 -8 8 H158 a8 8 0 0 1 -8 -8 Z" fill="#fcf3e4" stroke="#e6d0ae" stroke-width="2" stroke-linejoin="round"/>
  <path d="M152 266 L262 194 M408 266 L298 194" stroke="#ecd9bb" stroke-width="2"/>
  <circle cx="280" cy="204" r="26" fill="#8e1538"/>
  <circle cx="280" cy="204" r="19" fill="none" stroke="#c4506f" stroke-width="2.5"/>
  <path d="M280 214 l-9 -9 a5.5 5.5 0 0 1 9 -6.5 a5.5 5.5 0 0 1 9 6.5 z" fill="#f4c7d4"/>
</svg>`

await png(hero, 'hero.png', 560)
await sharp(fileURLToPath(new URL('../apps/web/public/images/brand.png', import.meta.url))).resize({ width: 440 }).png({ compressionLevel: 9 }).toFile(fileURLToPath(new URL('logo.png', out)))
for (const network of socialNetworks) await png(icon(network.svg, '#ffffff', 64, true), network.key + '.png', 64)
await png(icon('<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>', '#7a0f3a', 48), 'clock.png', 40)
await png(icon('<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/>', '#7a0f3a', 48), 'help.png', 40)
console.log('Email images written to apps/web/public/images/email')
