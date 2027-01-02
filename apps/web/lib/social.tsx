// Social profiles the admin can add under Settings → General. The same icons are used in the website footer
// and, as generated PNG files in /images/email, in every email.

export type SocialKey = 'instagram' | 'facebook' | 'youtube' | 'pinterest' | 'x' | 'linkedin' | 'whatsapp'
export type SocialLinks = Partial<Record<SocialKey, string>>

/** 24×24 stroke icons (inner SVG markup, static). */
export const socialNetworks: { key: SocialKey; label: string; svg: string }[] = [
  { key: 'instagram', label: 'Instagram', svg: '<rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6" fill="currentColor"/>' },
  { key: 'facebook', label: 'Facebook', svg: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>' },
  { key: 'youtube', label: 'YouTube', svg: '<path d="M2.5 17a24.1 24.1 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.6 49.6 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.1 24.1 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.6 49.6 0 0 1-16.2 0A2 2 0 0 1 2.5 17"/><path d="m10 15 5-3-5-3z"/>' },
  { key: 'pinterest', label: 'Pinterest', svg: '<path d="M8 20l4-9"/><path d="M10.7 14c.44 1.26 1.43 2 2.55 2 2.07 0 3.75-1.55 3.75-4a5 5 0 1 0-9.7 1.7"/><circle cx="12" cy="12" r="9"/>' },
  { key: 'x', label: 'X (Twitter)', svg: '<path d="M4 4l11.7 16H20L8.3 4z"/><path d="M4 20l6.8-6.8m2.4-2.4L20 4"/>' },
  { key: 'linkedin', label: 'LinkedIn', svg: '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>' },
  { key: 'whatsapp', label: 'WhatsApp', svg: '<path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21"/><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1"/>' },
]

export function SocialIcon({ svg, size = 20 }: { svg: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />
}
