import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Same policy as backend/src/vitalx/api/security.py. The production build has no inline
// scripts, so script-src 'self' holds. Styles allow inline for React style attributes.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "form-action 'self'",
].join('; ')

const BASE_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
}

const backendPort = process.env.VITALX_LOCAL_API_PORT ?? '8000'
if (!/^\d{1,5}$/.test(backendPort) || Number(backendPort) > 65535) throw Error('Invalid local API port')
const api = { '/api': 'http://127.0.0.1:' + backendPort }

// Localhost-first: both servers bind 127.0.0.1 and proxy /api to the FastAPI backend.
// The dev server omits the CSP because Vite's hot reload injects an inline script.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { host: '127.0.0.1', port: 5173, strictPort: true, proxy: api, headers: BASE_HEADERS },
  preview: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true,
    proxy: api,
    headers: { ...BASE_HEADERS, 'Content-Security-Policy': CSP },
  },
})
