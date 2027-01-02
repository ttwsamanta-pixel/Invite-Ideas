import { Body, Controller, Get, Post, Put, UseGuards, Req, Param, Patch, Query, BadRequestException } from '@nestjs/common'
import { mkdir, writeFile, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'
import { z } from 'zod'
import { AdminGuard, AuthGuard, AuthService, Mail, type AuthRequest } from './auth'
import { Db, email, note, short, slug, secureUrl, validate, weddingField, weddingLayout, weddingTheme, storage, token } from './core'
import { Invitations } from './invitations'
import { Payments } from './payments'
import { Settings, settingsInput } from './settings'
import { emails } from './emails'

const imagePath = z.string().regex(/^\/images\/(?:wedding\/)?[a-z0-9-]+\.webp$/)
const configSchema = z.object({ editorLabels: z.object({ name: short.optional(), story: short.optional(), family: short.optional() }).optional(), theme: weddingTheme, layout: weddingLayout.optional(), componentKey: z.string().regex(/^[A-Za-z][A-Za-z0-9-]{0,79}$/).optional(), opening: z.union([z.literal('envelope'), z.object({ type: z.enum(['envelope', 'royal-gate', 'floral-curtain', 'mirror-reveal', 'parchment', 'lotus-arch']), duration: z.number().int().min(1000).max(15000) })]).optional(), fields: z.array(weddingField).max(10).refine(items => new Set(items.map(item => item.key)).size === items.length).optional(), language: z.enum(['en', 'bn', 'hi']).optional(), place: short.optional(), events: z.array(short).min(1).max(20).optional(), names: short, image: imagePath, sections: z.array(z.enum(['events', 'countdown', 'gallery', 'story', 'family', 'rsvp', 'music'])).max(7) })
const metadata = z.object({
  name: short, description: note, image: z.union([imagePath, z.string().regex(/^\/api\/template-thumbnails\/[a-f0-9]{64}\.webp$/)]), style: short, categoryId: slug,
  classification: z.enum(['Basic', 'Standard', 'Premium', 'Luxury']),
  culture: short.nullable().optional(), subcategory: short.nullable().optional(),
  sortOrder: z.number().int().min(0).max(9999).optional(),
})
const priceSchema = z.object({
  regularPrice: z.number().int().min(100).max(10_000_000),
  offerPrice: z.number().int().min(100).max(10_000_000),
}).refine(prices => prices.offerPrice <= prices.regularPrice)
const audit = (actorId: string, action: string, targetId: string) => ({ actorId, action, targetId, detail: {} })

@Controller('admin')
@UseGuards(AuthGuard, AdminGuard)
export class AdminController {
  constructor(private readonly db: Db, private readonly invitations: Invitations, private readonly auth: AuthService, private readonly mail: Mail, private readonly settings: Settings, private readonly payments: Payments) {}

  @Get()
  async dashboard() {
    const [users, invitations, orders, logs, totals] = await Promise.all([
      this.db.user.findMany({ where: { role: 'CUSTOMER' }, orderBy: { createdAt: 'desc' }, take: 500, select: { id: true, name: true, email: true, verifiedAt: true, createdAt: true, googleId: true, _count: { select: { invitations: true } } } }),
      this.db.invitation.findMany({ take: 500, orderBy: { createdAt: 'desc' }, select: { id: true, title: true, names: true, source: true, status: true, slug: true, finalEventAt: true, createdAt: true, owner: { select: { name: true, email: true } }, templateVersion: { select: { template: { select: { name: true, image: true } } } }, order: { select: { amount: true, status: true, method: true } } } }),
      this.db.order.findMany({ take: 500, orderBy: { createdAt: 'desc' }, include: { invitation: { select: { title: true, owner: { select: { name: true, email: true } }, templateVersion: { select: { template: { select: { image: true, category: { select: { name: true } } } } } } } } } }),
      this.db.activityLog.findMany({ take: 200, orderBy: { createdAt: 'desc' }, include: { actor: { select: { name: true } } } }),
      this.db.order.aggregate({ where: { status: 'SUCCESS' }, _sum: { amount: true }, _count: true }),
    ])
    return { users, invitations: invitations.map(invitation => this.invitations.present(invitation)), orders, logs, totals }
  }

  @Get('overview')
  async overview(@Query() query: unknown) {
    const { days } = validate(z.object({ days: z.enum(['7', '30', '90']).default('30') }), query)
    const now = new Date()
    const day = 86_400_000
    const offset = 19_800_000
    const today = Math.floor((now.getTime() + offset) / day) * day - offset
    const start = new Date(today - (Number(days) - 1) * day)
    const end = new Date(today + day)
    const date = { gte: start, lt: end }
    const [customers, states, expired, pending, rsvp, paid, daily] = await Promise.all([
      this.db.user.count({ where: { role: 'CUSTOMER' } }),
      this.db.invitation.groupBy({ by: ['status'], _count: true }),
      this.db.invitation.count({ where: { status: 'ACTIVE', finalEventAt: { lte: now } } }),
      this.db.order.count({ where: { status: 'PENDING' } }),
      this.db.rsvp.count({ where: { createdAt: date } }),
      this.db.order.groupBy({ by: ['method'], where: { status: 'SUCCESS', paidAt: date }, _sum: { amount: true } }),
      this.db.$queryRaw<{ date: string; revenue: bigint; orders: bigint }[]>`
        SELECT DATE_FORMAT(DATE_ADD(paidAt, INTERVAL 330 MINUTE), '%Y-%m-%d') AS date,
          SUM(amount) AS revenue, COUNT(*) AS orders
        FROM orders WHERE status = 'SUCCESS' AND paidAt >= ${start} AND paidAt < ${end}
        GROUP BY date ORDER BY date
      `,
    ])
    const status: Record<string, number> = { ACTIVE: 0, DRAFT: 0, PAYMENT_PENDING: 0, LOCKED: 0, ARCHIVED: 0 }
    for (const row of states) status[row.status] = row._count
    status.ACTIVE -= expired
    status.LOCKED += expired
    const offline = paid.find(row => row.method === 'OFFLINE')?._sum.amount ?? 0
    const revenue = paid.reduce((total, row) => total + (row._sum.amount ?? 0), 0)
    const series = Array.from({ length: Number(days) }, (_, index) => {
      const date = new Date(start.getTime() + offset + index * day).toISOString().slice(0, 10)
      const row = daily.find(entry => entry.date === date)
      return { date, revenue: Number(row?.revenue ?? 0), orders: Number(row?.orders ?? 0) }
    })
    return { customers, status, pending, rsvp, revenue, offline, online: revenue - offline, series }
  }

  @Get('reports')
  report(@Query() raw: unknown) {
    const dates = validate(z.object({ from: z.iso.date().optional(), to: z.iso.date().optional() }), raw)
    if (dates.from && dates.to && dates.from > dates.to) throw new BadRequestException('The start must be on or before the end date.')
    const paidAt = {
      gte: dates.from ? new Date(dates.from + 'T00:00:00+05:30') : undefined,
      lt: dates.to ? new Date(Date.parse(dates.to + 'T00:00:00+05:30') + 86_400_000) : undefined,
    }
    return this.db.order.groupBy({ by: ['source', 'method'], where: { status: 'SUCCESS', paidAt }, _sum: { amount: true }, _count: true })
  }

  @Post('invitations/:id/archive')
  async archive(@Req() req: AuthRequest, @Param('id') id: string) {
    return this.db.$transaction(async tx => {
      const changed = await tx.invitation.updateMany({
        where: { id, status: { in: ['ACTIVE', 'LOCKED'] }, finalEventAt: { lte: new Date() } },
        data: { status: 'ARCHIVED' },
      })
      if (!changed.count) throw new BadRequestException('Only invitations with a completed final event can be archived.')
      await tx.activityLog.create({ data: audit(req.account.id, 'INVITATION_ARCHIVED', id) })
      return { ok: true }
    })
  }

  @Post('customers')
  async createCustomer(@Req() req: AuthRequest, @Body() raw: unknown) {
    const input = validate(z.object({ name: short, email }), raw)
    return this.db.$transaction(async tx => {
      const customer = await tx.user.upsert({ where: { email: input.email }, create: input, update: {}, select: { id: true, email: true, name: true, role: true } })
      if (customer.role !== 'CUSTOMER') throw new BadRequestException('A customer account is required.')
      await tx.activityLog.create({ data: audit(req.account.id, 'CUSTOMER_ASSISTED', customer.id) })
      return customer
    })
  }

  @Post('customers/:id/activation')
  async activation(@Param('id') id: string) {
    if (!(await this.mail.available())) throw new BadRequestException('Email delivery is unavailable.')
    const customer = await this.db.user.findFirst({ where: { id, role: 'CUSTOMER' } })
    if (!customer) throw new BadRequestException('Customer unavailable.')
    if (customer.verifiedAt) await this.mail.send(customer.email, emails.account(await this.mail.brand(), customer.name))
    else await this.auth.emailToken(customer, 'verify', true)
    return { ok: true }
  }

  @Post('invitations')
  async createInvitation(@Body() raw: unknown) {
    const { ownerId } = validate(z.object({ ownerId: z.uuid() }), raw)
    const customer = await this.db.user.findFirst({ where: { id: ownerId, role: 'CUSTOMER' } })
    if (!customer) throw new BadRequestException('Customer unavailable.')
    return this.invitations.create(raw, ownerId, 'ADMIN')
  }

  @Post('categories')
  category(@Req() req: AuthRequest, @Body() raw: unknown) {
    const data = validate(z.object({ slug, name: short }), raw)
    return this.db.$transaction([
      this.db.category.upsert({ where: { slug: data.slug }, create: data, update: { name: data.name } }),
      this.db.activityLog.create({ data: audit(req.account.id, 'CATEGORY_SAVED', data.slug) }),
    ])
  }

  @Post('templates')
  createTemplate(@Req() req: AuthRequest, @Body() raw: unknown) {
    const data = validate(metadata.extend({
      slug, badge: short.optional(),
      regularPrice: z.number(), offerPrice: z.number(), config: configSchema,
    }), raw)
    validate(priceSchema, data)
    const { config, ...template } = data
    return this.db.$transaction([
      this.db.template.create({ data: { ...template, versions: { create: { number: 1, config } } } }),
      this.db.activityLog.create({ data: audit(req.account.id, 'TEMPLATE_CREATED', template.slug) }),
    ])
  }

  @Patch('templates/:slug')
  updateTemplate(@Req() req: AuthRequest, @Param('slug') id: string, @Body() raw: unknown) {
    const { status, ...fields } = validate(metadata.partial().extend({ regularPrice: z.number(), offerPrice: z.number(), featured: z.boolean(), active: z.boolean().optional(), status: z.enum(['PUBLISHED', 'UNPUBLISHED', 'ARCHIVED']).optional() }), raw)
    validate(priceSchema, fields)
    return this.db.$transaction([
      this.db.template.update({ where: { slug: id }, data: { ...fields, ...(status ? { active: status === 'PUBLISHED', archivedAt: status === 'ARCHIVED' ? new Date() : null } : fields.active === true ? { archivedAt: null } : {}) } }),
      this.db.activityLog.create({ data: audit(req.account.id, 'TEMPLATE_UPDATED', id) }),
    ])
  }

  @Post('templates/:slug/thumbnail')
  async uploadThumbnail(@Req() req: AuthRequest, @Param('slug') id: string, @Body() raw: unknown) {
    const input = validate(z.object({ data: z.string().max(6_666_668).regex(/^[A-Za-z0-9+/]+={0,2}$/) }), raw)
    const buffer = Buffer.from(input.data, 'base64')
    if (buffer.length > 5_000_000) throw new BadRequestException('Choose an image under 5 MB.')
    const image = sharp(buffer, { limitInputPixels: 25_000_000 })
    const metadata = await image.metadata().catch(() => null)
    if (!metadata?.format || !['jpeg', 'png', 'webp'].includes(metadata.format) || (metadata.pages || 1) > 1) {
      throw new BadRequestException('Choose a valid JPEG, PNG or WebP thumbnail.')
    }
    const thumbnail = await image.rotate().resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 85 }).toBuffer().catch(() => { throw new BadRequestException('The thumbnail could not be decoded.') })
    const file = token() + '.webp'
    const directory = join(storage(), 'template-thumbnails')
    const destination = join(directory, file)
    const url = '/api/template-thumbnails/' + file
    await mkdir(directory, { recursive: true })
    await writeFile(destination, thumbnail, { flag: 'wx' })
    return this.db.$transaction([
      this.db.template.update({ where: { slug: id }, data: { image: url }, select: { image: true } }),
      this.db.activityLog.create({ data: audit(req.account.id, 'TEMPLATE_THUMBNAIL_UPDATED', id) }),
    ]).catch(async error => { await unlink(destination).catch(() => undefined); throw error })
  }

  @Get('templates')
  templates() { return this.db.template.findMany({ include: { category: { select: { slug: true, name: true } }, versions: { orderBy: { number: 'desc' }, take: 1 } } }) }

  @Post('templates/:slug/versions')
  version(@Req() req: AuthRequest, @Param('slug') id: string, @Body() raw: unknown) {
    const config = validate(configSchema, raw)
    return this.db.$transaction(async tx => {
      const latest = await tx.templateVersion.findFirstOrThrow({ where: { templateId: id }, orderBy: { number: 'desc' } })
      const version = await tx.templateVersion.create({ data: { templateId: id, number: latest.number + 1, config } })
      await tx.activityLog.create({ data: audit(req.account.id, 'TEMPLATE_VERSION_CREATED', version.id) })
      return version
    })
  }

  @Post('music')
  music(@Req() req: AuthRequest, @Body() raw: unknown) {
    const data = validate(z.object({ name: short, artist: short, license: short, file: secureUrl }), raw)
    return this.db.$transaction(async tx => {
      const track = await tx.musicTrack.create({ data })
      await tx.activityLog.create({ data: audit(req.account.id, 'MUSIC_ADDED', track.id) })
      return track
    })
  }

  @Post('templates/:slug/status')
  async templateStatus(@Req() req: AuthRequest, @Param('slug') id: string, @Body() raw: unknown) {
    const { status } = validate(z.object({ status: z.enum(['PUBLISHED', 'UNPUBLISHED', 'ARCHIVED']) }), raw)
    await this.db.$transaction([
      this.db.template.update({ where: { slug: id }, data: { active: status === 'PUBLISHED', archivedAt: status === 'ARCHIVED' ? new Date() : null } }),
      this.db.activityLog.create({ data: { actorId: req.account.id, action: 'TEMPLATE_' + status, targetId: id, detail: {} } }),
    ])
    return { ok: true }
  }

  @Post('templates/:slug/featured')
  async templateFeatured(@Req() req: AuthRequest, @Param('slug') id: string, @Body() raw: unknown) {
    const { featured } = validate(z.object({ featured: z.boolean() }), raw)
    await this.db.$transaction([
      this.db.template.update({ where: { slug: id }, data: { featured } }),
      this.db.activityLog.create({ data: { actorId: req.account.id, action: featured ? 'TEMPLATE_FEATURED' : 'TEMPLATE_UNFEATURED', targetId: id, detail: {} } }),
    ])
    return { ok: true }
  }

  @Get('categories')
  categories() { return this.db.category.findMany({ orderBy: { name: 'asc' }, include: { _count: { select: { templates: true } } } }) }

  @Get('music')
  musicList() { return this.db.musicTrack.findMany({ orderBy: { name: 'asc' }, include: { _count: { select: { invitations: true } } } }) }

  @Patch('music/:id')
  async musicUpdate(@Req() req: AuthRequest, @Param('id') id: string, @Body() raw: unknown) {
    const data = validate(z.object({ active: z.boolean().optional(), name: short.optional(), artist: short.optional(), license: short.optional(), file: secureUrl.optional() }), raw)
    return this.db.$transaction(async tx => {
      const track = await tx.musicTrack.update({ where: { id }, data })
      await tx.activityLog.create({ data: audit(req.account.id, 'MUSIC_UPDATED', id) })
      return track
    })
  }

  @Get('settings')
  async settingsView() {
    const [general, email, payments, signin, status] = await Promise.all([
      this.settings.view('general'), this.settings.view('email'), this.settings.view('payments'), this.settings.view('signin'), this.settings.status(),
    ])
    return { general, email, payments, signin, status }
  }

  @Put('settings/:section')
  async settingsSave(@Req() req: AuthRequest, @Param('section') rawSection: string, @Body() raw: unknown) {
    const section = validate(settingsInput.section, rawSection)
    const { values, clear } = validate(settingsInput.body, raw)
    await this.settings.save(section, values, clear)
    // Only the section name is logged, never the values.
    await this.db.activityLog.create({ data: { actorId: req.account.id, action: 'SETTINGS_UPDATED', targetId: section, detail: {} } })
    return this.settingsView()
  }

  @Post('settings/email/test')
  async testEmail(@Req() req: AuthRequest) {
    const mailer = await this.settings.mailer()
    if (!mailer) throw new BadRequestException('Email is not set up yet. Save your SMTP details first.')
    try {
      await mailer.transport.verify()
      const message = emails.test(await this.settings.brand())
      await mailer.transport.sendMail({ to: req.account.email, from: mailer.from, subject: message.subject, html: message.html, text: message.text })
    } catch (error) {
      throw new BadRequestException('The mail server refused the connection: ' + String((error as Error).message || error).slice(0, 200))
    }
    return { ok: true, to: req.account.email }
  }

  @Post('settings/payments/test')
  async testRazorpay() {
    const razorpay = await this.settings.razorpay()
    if (!razorpay) throw new BadRequestException('Razorpay is switched off or its keys are missing.')
    await this.payments.gateway('orders?count=1', undefined, razorpay).catch(() => { throw new BadRequestException('Razorpay did not accept these keys. Check the key ID and key secret.') })
    return { ok: true, mode: razorpay.keyId.startsWith('rzp_live_') ? 'live' : 'test' }
  }
}
