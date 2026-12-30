// En local arranca `astro dev`. En Render (o si se define PORT/SERVE_STATIC)
// sirve el build estático de dist/ para no gastar memoria con el dev server.
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const hosted =
  process.env.SERVE_STATIC === '1' ||
  Boolean(process.env.RENDER) ||
  Boolean(process.env.RENDER_EXTERNAL_URL) ||
  Boolean(process.env.RENDER_SERVICE_ID) ||
  Boolean(process.env.PORT)

if (hosted) {
  await import('./serve.mjs')
} else {
  const astroBin = fileURLToPath(new URL('../node_modules/astro/bin/astro.mjs', import.meta.url))
  const child = spawn(process.execPath, [astroBin, 'dev', ...process.argv.slice(2)], {
    stdio: 'inherit',
  })
  child.on('exit', (code, signal) => {
    if (signal) process.kill(process.pid, signal)
    else process.exit(code ?? 0)
  })
}
