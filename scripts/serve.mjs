// Servidor estático mínimo para servir dist/ en Render o cualquier hosting Node.
// Uso: pnpm start  (escucha en 0.0.0.0:$PORT, por defecto 4321)
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve, sep } from 'node:path'

const root = resolve(process.env.KYLO_DIST_DIR || 'dist')
const port = Number(process.env.PORT || 4321)
const host = process.env.HOST || '0.0.0.0'

if (!existsSync(root)) {
  console.error(`No existe ${root}. Ejecuta "pnpm build" antes de iniciar el servidor.`)
  process.exit(1)
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
}

function resolveRequestPath(rawUrl) {
  let pathname
  try {
    pathname = decodeURIComponent(new URL(rawUrl || '/', 'http://localhost').pathname)
  } catch {
    return null
  }
  if (pathname.includes('\0')) return null

  const candidate = resolve(root, pathname.replace(/^[/\\]+/, ''))
  if (candidate !== root && !candidate.startsWith(root + sep)) return null

  if (existsSync(candidate)) {
    const stat = statSync(candidate)
    if (stat.isFile()) return candidate
    if (stat.isDirectory()) {
      const index = join(candidate, 'index.html')
      if (existsSync(index)) return index
    }
  }

  if (!extname(candidate) && existsSync(`${candidate}.html`)) {
    return `${candidate}.html`
  }

  return null
}

const server = createServer((request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' })
    response.end('Method Not Allowed')
    return
  }

  const file = resolveRequestPath(request.url)
  if (!file) {
    response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
    response.end('<!doctype html><meta charset="utf-8"><title>404</title><h1>404</h1>')
    return
  }

  const stat = statSync(file)
  const isHashedAsset = file.includes(`${sep}_astro${sep}`)
  response.writeHead(200, {
    'Content-Type': MIME[extname(file).toLowerCase()] || 'application/octet-stream',
    'Content-Length': stat.size,
    'Cache-Control': isHashedAsset ? 'public, max-age=31536000, immutable' : 'no-cache',
  })

  if (request.method === 'HEAD') {
    response.end()
    return
  }

  const stream = createReadStream(file)
  stream.on('error', () => {
    if (!response.headersSent) response.writeHead(500)
    response.end()
  })
  stream.pipe(response)
})

server.listen(port, host, () => {
  console.log(`Kylo static server listening on http://${host}:${port}`)
})
