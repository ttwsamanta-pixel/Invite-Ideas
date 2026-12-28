const { createServer } = require('node:http')
const { join } = require('node:path')

process.env.NODE_ENV = 'production'
const port = Number(process.env.PORT || 3000)
process.env.API_ORIGIN = process.env.APP_ORIGIN || 'http://127.0.0.1:' + port

let api
let web
const server = createServer((req, res) => {
  const handler = /^\/api(?:\/|\?|$)/.test(req.url) ? api : web
  if (!handler) {
    res.writeHead(503, { 'Retry-After': '5' }).end('InviteIdeas is starting.')
    return
  }
  Promise.resolve().then(() => handler(req, res)).catch(error => {
    console.error(error)
    if (res.headersSent) res.destroy()
    else res.writeHead(500).end('InviteIdeas could not serve this request.')
  })
})

function fail(error) {
  console.error(error)
  process.exit(1)
}

async function prepare() {
  const { createApi } = require('./apps/api/dist/main.js')
  const next = require('next')({ dev: false, dir: join(__dirname, 'apps/web'), hostname: '0.0.0.0', port })
  const app = await createApi()
  await app.init()
  api = app.getHttpAdapter().getInstance()
  await next.prepare()
  web = next.getRequestHandler()
  app.enableShutdownHooks()
  console.log('InviteIdeas is ready.')
}

server.once('error', fail)
server.listen(port, '0.0.0.0', () => { void prepare().catch(fail) })
