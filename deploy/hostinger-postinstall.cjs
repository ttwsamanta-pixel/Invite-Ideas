const { spawnSync } = require('node:child_process')

if (process.env.INVITEIDEAS_HOSTINGER_BUILD === '1') {
  const npm = process.env.npm_execpath
  if (!npm) throw new Error('Run the Hostinger install hook through npm.')
  const result = spawnSync(process.execPath, [npm, 'run', 'build:hostinger'], {
    stdio: 'inherit',
  })
  if (result.error) throw result.error
  process.exitCode = result.status ?? 1
}
