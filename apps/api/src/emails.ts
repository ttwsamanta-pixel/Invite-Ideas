import { origin } from './core'

// Branded transactional emails. Every message shares one layout: logo header, illustration, title, message,
// call-to-action button with a copyable link, a highlighted note, help contact and a footer with social icons.
// Layout uses tables and inline styles so it renders the same in Gmail, Outlook and phone mail apps.

export type Brand = { siteName: string; supportEmail: string; social: Record<string, string> }
export type EmailMessage = { subject: string; html: string; text: string }
type Content = {
  subject: string; preheader: string; title: string; name?: string | null; paragraphs: string[]
  button?: { label: string; url: string }; showLink?: boolean; note?: string; secondary?: { text: string; label: string; url: string }; ignore?: string
}

const colors = { plum: '#7a0f3a', deep: '#5c0b2c', gold: '#c9973f', cream: '#fdf7f1', ink: '#3b2a31', muted: '#6e5a64', line: '#efe2d9', pill: '#fbeaee' }
const socialLabels: Record<string, string> = { instagram: 'Instagram', facebook: 'Facebook', youtube: 'YouTube', pinterest: 'Pinterest', x: 'X', linkedin: 'LinkedIn', whatsapp: 'WhatsApp' }
const escape = (value: string) => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
/** Escapes text, then turns **bold** into <strong>. */
const rich = (value: string) => escape(value).replace(/\*\*(.+?)\*\*/g, `<strong style="color:${colors.plum}">$1</strong>`)
const plain = (value: string) => value.replace(/\*\*(.+?)\*\*/g, '$1')
const firstName = (name?: string | null) => (name || '').trim().split(/\s+/)[0] || ''

function render(content: Content, brand: Brand): EmailMessage {
  const site = origin()
  const image = (file: string) => site + '/images/email/' + file
  const font = "font-family:'Segoe UI',Helvetica,Arial,sans-serif"
  const serif = "font-family:Georgia,'Times New Roman',serif"
  const greeting = content.name ? `Hi ${firstName(content.name)},` : 'Hi there,'
  const social = Object.entries(brand.social).filter(([key]) => socialLabels[key])
  const button = content.button ? `
    <tr><td align="center" style="padding:26px 0 8px">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
        <td align="center" bgcolor="${colors.plum}" style="border-radius:12px;background:${colors.plum}">
          <a href="${escape(content.button.url)}" target="_blank" style="display:inline-block;padding:15px 34px;${font};font-size:17px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:12px">${escape(content.button.label)} &rarr;</a>
        </td></tr></table>
    </td></tr>` : ''
  const link = content.button && content.showLink ? `
    <tr><td align="center" style="padding:16px 0 4px;${font};font-size:14px;color:${colors.muted}">Or copy and paste this link into your browser:</td></tr>
    <tr><td style="padding:6px 0 0">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
        <td style="padding:12px 16px;border:1px solid ${colors.line};border-radius:10px;background:#ffffff;${font};font-size:13px;line-height:1.5;word-break:break-all">
          <a href="${escape(content.button.url)}" target="_blank" style="color:${colors.plum};text-decoration:none">${escape(content.button.url)}</a>
        </td></tr></table>
    </td></tr>` : ''
  const note = content.note ? `
    <tr><td align="center" style="padding:20px 0 0">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
        <td style="padding:10px 18px;border-radius:999px;background:${colors.pill};${font};font-size:14px;color:${colors.ink}">
          <img src="${image('clock.png')}" width="18" height="18" alt="" style="vertical-align:-4px;margin-right:8px;border:0">${rich(content.note)}
        </td></tr></table>
    </td></tr>` : ''
  const secondary = content.secondary ? `
    <tr><td align="center" style="padding:18px 0 0;${font};font-size:14px;color:${colors.muted}">${escape(content.secondary.text)} <a href="${escape(content.secondary.url)}" target="_blank" style="color:${colors.plum};font-weight:700;text-decoration:none">${escape(content.secondary.label)}</a></td></tr>` : ''
  const ignore = content.ignore ? `<tr><td align="center" style="padding:20px 0 0;${font};font-size:14px;line-height:1.6;color:${colors.muted}">${escape(content.ignore)}</td></tr>` : ''
  const help = brand.supportEmail ? `
    <tr><td style="padding:26px 0 0"><div style="border-top:1px solid ${colors.line};font-size:0;line-height:0">&nbsp;</div></td></tr>
    <tr><td align="center" style="padding:20px 0 0;${font};font-size:16px;font-weight:700;color:${colors.plum}">
      <img src="${image('help.png')}" width="20" height="20" alt="" style="vertical-align:-4px;margin-right:6px;border:0">Need help?</td></tr>
    <tr><td align="center" style="padding:6px 0 0;${font};font-size:15px;color:${colors.ink}">Contact us at <a href="mailto:${escape(brand.supportEmail)}" style="color:${colors.plum};text-decoration:none;font-weight:600">${escape(brand.supportEmail)}</a></td></tr>` : ''
  const icons = social.map(([key, url]) => `<a href="${escape(url)}" target="_blank" style="display:inline-block;margin:0 4px;text-decoration:none"><img src="${image(key + '.png')}" width="32" height="32" alt="${socialLabels[key]}" style="border:0;display:block"></a>`).join('')

  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${escape(content.subject)}</title></head>
<body style="margin:0;padding:0;background:#f4ece6">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${escape(content.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f4ece6" style="background:#f4ece6"><tr><td align="center" style="padding:24px 12px">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:${colors.cream};border:1px solid #ecdcd0;border-radius:18px;overflow:hidden">
    <tr><td align="center" style="padding:30px 24px 6px">
      <a href="${site}" target="_blank" style="text-decoration:none"><img src="${image('logo.png')}" width="220" alt="${escape(brand.siteName)}" style="display:block;border:0;width:220px;max-width:70%;height:auto"></a>
    </td></tr>
    <tr><td align="center" style="padding:6px 24px 0;${font};font-size:11px;letter-spacing:2px;color:${colors.ink}">
      <span style="color:${colors.gold}">&mdash;&mdash;&nbsp;</span> DIGITAL INVITATIONS FOR EVERY OCCASION <span style="color:${colors.gold}">&nbsp;&mdash;&mdash;</span>
    </td></tr>
    <tr><td align="center" style="padding:18px 24px 0"><img src="${image('hero.png')}" width="280" alt="" style="display:block;border:0;width:280px;max-width:80%;height:auto"></td></tr>
    <tr><td align="center" style="padding:10px 28px 0;${serif};font-size:34px;line-height:1.2;font-weight:700;color:${colors.plum}">${escape(content.title)}</td></tr>
    <tr><td style="padding:22px 44px 0">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td style="${font};font-size:18px;font-weight:700;color:${colors.plum}">${escape(greeting)}</td></tr>
        ${content.paragraphs.map(paragraph => `<tr><td style="padding:10px 0 0;${font};font-size:16px;line-height:1.6;color:${colors.ink}">${rich(paragraph)}</td></tr>`).join('')}
        ${button}${link}${note}${secondary}${ignore}${help}
      </table>
    </td></tr>
    <tr><td style="padding:30px 0 0">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${colors.deep}" style="background:${colors.deep};border-top:4px solid ${colors.gold}">
        <tr><td align="center" style="padding:24px 24px 6px;${serif};font-size:24px;font-weight:700;color:#ffffff">${escape(brand.siteName)}</td></tr>
        <tr><td align="center" style="padding:0 24px;${font};font-size:13px;line-height:1.6;color:#f3d9e2">Digital invitations for weddings, engagements, birthdays, ceremonies &amp; more.</td></tr>
        ${icons ? `<tr><td align="center" style="padding:16px 24px 0">${icons}</td></tr>` : ''}
        <tr><td align="center" style="padding:16px 24px 22px;${font};font-size:12px;color:#d9b3c2"><a href="${site}" target="_blank" style="color:#f3d9e2;text-decoration:none">${escape(site.replace(/^https?:\/\//, ''))}</a> &nbsp;&middot;&nbsp; &copy; ${new Date().getFullYear()} ${escape(brand.siteName)}</td></tr>
      </table>
    </td></tr>
  </table>
</td></tr></table>
</body></html>`

  const text = [
    content.title, '', greeting, '', ...content.paragraphs.map(plain).flatMap(line => [line, '']),
    ...(content.button ? [content.button.label + ': ' + content.button.url, ''] : []),
    ...(content.note ? [plain(content.note), ''] : []),
    ...(content.secondary ? [content.secondary.text + ' ' + content.secondary.url, ''] : []),
    ...(content.ignore ? [content.ignore, ''] : []),
    ...(brand.supportEmail ? ['Need help? Contact us at ' + brand.supportEmail, ''] : []),
    '— ' + brand.siteName + ' · ' + site,
    ...social.map(([key, url]) => socialLabels[key] + ': ' + url),
  ].join('\n')
  return { subject: content.subject, html, text }
}

export const emails = {
  verify: (brand: Brand, name: string | null | undefined, url: string, invitedByAdmin = false) => render({
    subject: 'Verify your InviteIdeas email', preheader: 'Confirm your email address to finish setting up your account.', title: 'Verify Your Email', name,
    paragraphs: [invitedByAdmin
      ? 'An **InviteIdeas** account has been created for you. Please verify your email address to activate it and set up your invitation.'
      : 'Thanks for signing up with **InviteIdeas**! To complete your registration and secure your account, please verify your email address.'],
    button: { label: 'Verify Email Address', url }, showLink: true, note: 'This verification link is valid for **24 hours**.',
    ignore: "If you didn't create an account with InviteIdeas, you can safely ignore this email.",
  }, brand),

  reset: (brand: Brand, name: string | null | undefined, url: string) => render({
    subject: 'Reset your InviteIdeas password', preheader: 'Use this link to choose a new password.', title: 'Reset Your Password', name,
    paragraphs: ['We received a request to reset the password for your **InviteIdeas** account. Click the button below to choose a new password.'],
    button: { label: 'Reset Password', url }, showLink: true, note: 'This reset link is valid for **1 hour**.',
    ignore: "If you didn't ask to reset your password, you can ignore this email. Your password will not change.",
  }, brand),

  account: (brand: Brand, name: string | null | undefined) => render({
    subject: 'Your InviteIdeas account', preheader: 'Sign in to view and manage your invitations.', title: 'Your Account Is Ready', name,
    paragraphs: ['Your **InviteIdeas** account is active. Sign in to view your invitations, make changes and share them with your guests.'],
    button: { label: 'Sign In', url: origin() + '/login' },
    secondary: { text: 'Forgot your password?', label: 'Reset it here', url: origin() + '/forgot' },
  }, brand),

  invitationLive: (brand: Brand, name: string | null | undefined, title: string, url: string) => render({
    subject: 'Your InviteIdeas invitation is live', preheader: 'Your payment is confirmed. Share your invitation with your guests.', title: 'Your Invitation Is Live!', name,
    paragraphs: [`Great news! Your payment is confirmed and **${title.replace(/\*/g, '')}** is now live.`, 'Share the link with your family and guests on WhatsApp, email or social media. Your dashboard also has a QR code you can download.'],
    button: { label: 'View Invitation', url }, showLink: true,
    secondary: { text: 'Manage RSVPs and details from', label: 'your dashboard', url: origin() + '/dashboard' },
  }, brand),

  test: (brand: Brand) => render({
    subject: 'InviteIdeas test email', preheader: 'Your email settings are working.', title: 'Email Is Working',
    paragraphs: ['This is a test message from your **InviteIdeas** admin panel. Your SMTP settings are working, so customers will receive activation, password reset and invitation emails.'],
    button: { label: 'Open Admin Panel', url: origin() + '/admin#settings' },
  }, brand),
}
