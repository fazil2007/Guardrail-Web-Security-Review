import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { spawn } from 'node:child_process'
import { id, port, name } from './config.mjs'
import { handle } from './backend.mjs'
const base = fileURLToPath(new URL('./web/', import.meta.url))
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.mp4': 'video/mp4',
  '.wasm': 'application/wasm',
  '.webmanifest': 'application/manifest+json',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}
export function makeServer() {
  return createServer(async (req, res) => {
    const fail = (status, error) => {
      res.writeHead(status, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ error }))
    }
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('X-Frame-Options', 'DENY')
    res.setHeader('Cache-Control', 'no-store')
    try {
      const host = req.headers.host || ''
      if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host))
        return fail(403, 'Use localhost')
      const origin = 'http://' + host
      if (req.headers.origin && req.headers.origin !== origin)
        return fail(403, 'Unexpected origin')
      const url = new URL(req.url, origin)
      if (url.pathname.startsWith('/api/p' + id + '/')) {
        if (req.headers['x-lab'] !== '1')
          return fail(403, 'Use the app interface')
        const chunks = []
        let size = 0
        for await (const chunk of req) {
          size += chunk.length
          if (size > 12 * 1024 * 1024) return fail(413, 'File exceeds 12 MiB')
          chunks.push(chunk)
        }
        const request = new Request(url, {
          method: req.method,
          headers: req.headers,
          body: chunks.length ? Buffer.concat(chunks) : undefined,
        })
        const response = await handle(request)
        res.writeHead(
          response.status,
          Object.fromEntries(response.headers.entries()),
        )
        res.end(Buffer.from(await response.arrayBuffer()))
        return
      }
      if (!['GET', 'HEAD'].includes(req.method))
        return fail(405, 'Method not allowed')
      const path = resolve(
        base,
        '.' +
          decodeURIComponent(
            url.pathname === '/' ? '/index.html' : url.pathname,
          ),
      )
      if (!path.startsWith(base)) return fail(404, 'Not found')
      const info = await stat(path)
      if (!info.isFile()) return fail(404, 'Not found')
      res.setHeader(
        'Content-Type',
        types[extname(path)] || 'application/octet-stream',
      )
      let from = 0,
        to = info.size - 1
      if (path.endsWith('.mp4')) {
        res.setHeader('Accept-Ranges', 'bytes')
        const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '')
        if (range) {
          from = +range[1]
          if (range[2]) to = Math.min(to, +range[2])
          if (from > to) return fail(416, 'Invalid range')
          res.statusCode = 206
          res.setHeader('Content-Range', `bytes ${from}-${to}/${info.size}`)
        }
      }
      res.setHeader('Content-Length', info.size ? to - from + 1 : 0)
      if (req.method === 'HEAD' || !info.size) return res.end()
      createReadStream(path, { start: from, end: to })
        .on('error', () => res.destroy())
        .pipe(res)
    } catch (e) {
      if (!res.headersSent)
        fail(
          e.code === 'ENOENT' ? 404 : 400,
          e.code === 'ENOENT'
            ? 'File not found'
            : 'Request failed. Verify the input and try again.',
        )
      else res.destroy()
    }
  })
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const listen = Number(process.env.PORT || port)
  const server = makeServer()
  server.on('error', (e) =>
    console.error(
      e.code === 'EADDRINUSE'
        ? 'Port is in use. Close the other copy or change PORT.'
        : e.message,
    ),
  )
  server.listen(listen, '127.0.0.1', () => {
    const url = 'http://127.0.0.1:' + server.address().port
    console.log(name + ' is running at ' + url + '   •   Ctrl+C to stop')
    if (process.argv.includes('--open')) {
      const cmd =
        process.platform === 'win32'
          ? 'explorer.exe'
          : process.platform === 'darwin'
            ? 'open'
            : 'xdg-open'
      spawn(cmd, [url], { stdio: 'ignore', detached: true })
        .on('error', () => {})
        .unref()
    }
  })
}
