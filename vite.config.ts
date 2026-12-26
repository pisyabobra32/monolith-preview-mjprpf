import { defineConfig, loadEnv } from 'vite'
import type { PreviewServer, ViteDevServer } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { receiveBooking } from './server/booking.ts'

function bookings(server: ViteDevServer | PreviewServer) {
  server.middlewares.use('/api/bookings', receiveBooking)
}

export default defineConfig(({ mode }) => {
  const pages = process.env.DEPLOY_TARGET === 'pages' || mode === 'pages'
  const demo = pages || mode === 'portable'
  const { SITE_URL } = loadEnv(mode, process.cwd(), 'SITE_')
  const origin = new URL(SITE_URL || 'http://localhost:4173')
  if (!['http:', 'https:'].includes(origin.protocol)) throw new Error('Проверьте SITE_URL')

  return {
    base: pages ? '/monolith-preview-mjprpf/' : '/',
    build: { license: { fileName: 'licenses.txt' } },
    define: { 'import.meta.env.DEMO_BOOKING': JSON.stringify(demo) },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'monolith',
        configureServer: demo ? undefined : bookings,
        configurePreviewServer: demo ? undefined : bookings,
        transformIndexHtml(html) {
          return demo ? html : html.replaceAll('https://pisyabobra32.github.io/monolith-preview-mjprpf/', origin.origin + '/')
        },
      },
    ],
    server: {
      fs: { deny: ['.env', '.env.*', '*.{crt,pem,mp3,flac,wav,zip,mp4}', '**/.git/**', '**/.data/**', '**/*.ndjson', '**/.review/**', '**/test-results/**', '**/delivery-monolith/**'] },
      watch: { ignored: ['**/.data/**', '**/.review/**', '**/test-results/**', '**/delivery-monolith/**'] },
    },
  }
})
