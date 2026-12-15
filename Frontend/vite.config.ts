import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

const base = process.env.GITHUB_PAGES === 'true' ? '/nhl-pk-analytics/' : '/'

// https://vite.dev/config/
export default defineConfig({
  base,
  define: { __TACTICAL__: JSON.stringify(Boolean(process.env.PK_REPLAY_DIR)) },
  plugins: [react(), {
    name: 'local-still-review',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__tactical', async (req, res) => {
        const dir = process.env.PK_REPLAY_DIR
        const match = req.url?.match(/^\/((?:watch\/)?(?:index|\d{10}-\d+))\.json$/)
        res.setHeader('Cache-Control', 'no-store')
        res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
        if (!dir || !match || req.socket.remoteAddress !== '127.0.0.1'
          || !/^127\.0\.0\.1:\d+$/.test(req.headers.host ?? '')
          || req.method !== 'GET' || req.headers['sec-fetch-site'] !== 'same-origin') {
          res.writeHead(404).end()
          return
        }
        try {
          const body = await readFile(join(dir, match[1] + '.json'))
          res.writeHead(200, { 'Content-Type': 'application/json' }).end(body)
        } catch (error) {
          if (match[1] === 'watch/index' && (error as NodeJS.ErrnoException).code === 'ENOENT') {
            res.writeHead(200, { 'Content-Type': 'application/json' }).end('[]')
            return
          }
          res.writeHead(404).end()
        }
      })
      // A fixed, opt-in local research file. Never import into static/portable builds.
      server.middlewares.use('/__review/edm-2025', async (req, res) => {
        const local = req.socket.remoteAddress === '127.0.0.1' && /^127\.0\.0\.1:\d+$/.test(req.headers.host ?? '')
        res.setHeader('Cache-Control', 'no-store')
        res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
        if (!local || req.method !== 'GET' || req.headers['sec-fetch-site'] !== 'same-origin'
            || !process.env.PK_REVIEW_FILE) {
          res.writeHead(204).end()
          return
        }
        try {
          const data = await readFile(process.env.PK_REVIEW_FILE)
          res.writeHead(200, { 'Content-Type': 'application/json' }).end(data)
        } catch {
          res.writeHead(204).end()
        }
      })
    },
  }],
})
