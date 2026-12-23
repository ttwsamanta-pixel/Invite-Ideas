const { spawn } = require('node:child_process')
const { createServer } = require('node:http')
const { join } = require('node:path')

process.env.NODE_ENV = 'production'
const apiPort = Number(process.env.API_PORT || 4000)
const port = Number(process.env.PORT || 3000)
if (port === apiPort) throw new Error('PORT and API_PORT must be different.')
process.env.API_ORIGIN = 'http://127.0.0.1:' + apiPort

const next = require('next')
const web = next({ dev: false, dir: join(__dirname, 'apps/web'), hostname: '0.0.0.0', port })
const api = spawn(process.execPath, ['dist/main.js'], {
  cwd: join(__dirname, 'apps/api'),
  env: { ...process.env, API_PORT: String(apiPort) },
  stdio: 'inherit',
})
let server
let stopping = false
function stop(code) {
  if (stopping) return
  stopping = true
  process.exitCode = code
  api.kill()
  server?.close()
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

async function start() {
  for (let attempt = 0; attempt < 60; attempt++) {
    if (stopping) return
    const response = await fetch(process.env.API_ORIGIN + '/api/health', { signal: AbortSignal.timeout(1000) }).catch(() => null)
    if (response?.ok) {
      await web.prepare()
      if (stopping) return
      server = createServer(web.getRequestHandler())
      server.once('error', fail)
      server.listen(port, '0.0.0.0', () => console.log('InviteIdeas listening on port ' + port))
      return
    }
    await new Promise(resolve => setTimeout(resolve, 500))
  }
  throw new Error('InviteIdeas API did not become ready.')
}
start().catch(fail)
