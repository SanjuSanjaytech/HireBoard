import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import searchHandler from './api/jobs/search.js'
import detailsHandler from './api/jobs/details.js'
import similarHandler from './api/jobs/similar.js'

function localApiPlugin() {
  return {
    name: 'hireboard-local-api',
    configureServer(server) {
      const handlers = {
        '/api/jobs/search': searchHandler,
        '/api/jobs/details': detailsHandler,
        '/api/jobs/similar': similarHandler,
      }

      server.middlewares.use((req, res, next) => {
        const pathname = new URL(req.url || '/', 'http://localhost').pathname
        const handler = handlers[pathname]
        if (!handler) return next()
        return handler(req, res)
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const serverKey = env.JSEARCH_API_KEY || env.VITE_JSEARCH_API_KEY
  if (serverKey) process.env.JSEARCH_API_KEY = serverKey

  return {
    // Only Supabase's public browser keys may enter client code. The legacy
    // VITE_JSEARCH_API_KEY is read above for local server routes, never bundled.
    envPrefix: ['VITE_SUPABASE_'],
    plugins: [react(), localApiPlugin()],
  }
})
