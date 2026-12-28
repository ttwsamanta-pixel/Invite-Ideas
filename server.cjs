const { spawn } = require('node:child_process')
const { createServer, request } = require('node:http')
const { join } = require('node:path')

process.env.NODE_ENV = 'production'
const port = Number(process.env.PORT || 3000)
const api = spawn(process.execPath, ['dist/main.js'], {
  cwd: join(__dirname, 'apps/api'),
  env: { ...process.env, API_PORT: '0' },
  stdio: ['inherit', 'inherit', 'inherit', 'ipc'],
})
let apiPort
let handleWeb
let stopping = false
const server = createServer((req, res) => {
  if (!handleWeb) {
    res.writeHead(503, { 'Retry-After': '5' }).end('InviteIdeas is starting.')
    return
  }
  if (!/^\/api(?:\/|\?|$)/.test(req.url)) {
    void handleWeb(req, res)
    return
  }
  const upstream = request({ hostname: '127.0.0.1', port: apiPort, method: req.method, path: req.url, headers: req.headers }, response => {
    res.writeHead(response.statusCode, response.headers)
    response.pipe(res)
  })
  upstream.on('error', () => {
    if (res.headersSent) res.destroy()
    else res.writeHead(502).end('InviteIdeas API unavailable.')
  })
  res.once('close', () => upstream.destroy())
  req.pipe(upstream)
})
function stop(code) {
  if (stopping) return
  stopping = true
  process.exitCode = code
  api.kill()
  server.close()
  setTimeout(() => process.exit(code), 5000).unref()
}
function fail(error) {
  console.error(error)
  stop(1)
}
api.once('error', fail)
api.once('exit', (code, signal) => fail(new Error('InviteIdeas API stopped: ' + (signal || code))))
process.once('SIGTERM', () => stop(0))
process.once('SIGINT', () => stop(0))

async function prepare(assignedPort) {
  apiPort = assignedPort
  process.env.API_ORIGIN = 'http://127.0.0.1:' + apiPort
  const next = require('next')
  const web = next({ dev: false, dir: join(__dirname, 'apps/web'), hostname: '0.0.0.0', port })
  await web.prepare()
  handleWeb = web.getRequestHandler()
  console.log('InviteIdeas is ready.')
}
api.once('message', assignedPort => { void prepare(assignedPort).catch(fail) })
server.once('error', fail)
server.listen(port, '0.0.0.0')
