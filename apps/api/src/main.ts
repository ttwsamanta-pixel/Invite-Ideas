import 'reflect-metadata'
import { Injectable, Module } from '@nestjs/common'
import { APP_GUARD, NestFactory } from '@nestjs/core'
import { JwtModule } from '@nestjs/jwt'
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { json, type Request, type Response, type NextFunction } from 'express'
import cookieParser from 'cookie-parser'
import helmet from 'helmet'
import { AdminController } from './admin'
import { AdminGuard, AuthController, AuthGuard, AuthService, Mail } from './auth'
import { ContentController } from './content'
import { CouponController } from './coupons'
import { Db, origin } from './core'
import { Invitations, InvitationsController } from './invitations'
import { PaymentController, Payments } from './payments'
import { PublicSettingsController, Settings } from './settings'

const secret = process.env.JWT_SECRET
if (!secret || secret.length < 32) throw new Error('Set JWT_SECRET to a random value of at least 32 characters.')

/**
 * Rate limits per visitor. Behind Cloudflare every request arrives from a Cloudflare address, so the visitor's
 * own address comes from the CF-Connecting-IP header that Cloudflare sets (and overwrites if a client sends one).
 */
@Injectable()
class VisitorThrottlerGuard extends ThrottlerGuard {
  protected override async getTracker(req: Record<string, unknown>) {
    const headers = req.headers as Record<string, string | string[] | undefined>
    const visitor = headers['cf-connecting-ip']
    return (typeof visitor === 'string' && visitor.length <= 45 ? visitor : undefined) || String(req.ip)
  }
}

@Module({
  imports: [JwtModule.register({ secret }), ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }])],
  controllers: [AuthController, InvitationsController, PaymentController, AdminController, ContentController, CouponController, PublicSettingsController],
  providers: [Db, Settings, AuthGuard, AdminGuard, AuthService, Mail, Invitations, Payments, { provide: APP_GUARD, useClass: VisitorThrottlerGuard }],
})
class AppModule {}

export async function createApi() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false })
  app.setGlobalPrefix('api')
  if (process.env.NODE_ENV === 'production') app.set('trust proxy', 'loopback')
  app.use(helmet({ contentSecurityPolicy: false }))
  app.use(cookieParser())
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store')
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.path !== '/api/payments/webhook' && req.get('origin') !== origin()) {
      res.status(403).json({ message: 'Request origin rejected.' })
      return
    }
    next()
  })
  app.use(json({
    limit: '8mb',
    verify(req, _res, buffer) {
      if (req.url === '/api/payments/webhook') (req as Request & { rawBody?: Buffer }).rawBody = buffer
    },
  }))
  return app
}

async function bootstrap() {
  const app = await createApi()
  app.enableShutdownHooks()
  await app.listen(Number(process.env.API_PORT || 4000), '127.0.0.1')
}
if (require.main === module) void bootstrap()
