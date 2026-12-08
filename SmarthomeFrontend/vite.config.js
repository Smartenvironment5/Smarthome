import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // De auth-routes van de backend beginnen zelf al met /api/auth, dus hier /api niet weghalen.
      // Moet boven '/api' staan: Vite neemt de eerste regel die past.
      '/api/auth': {
        target: 'https://localhost:7083',
        changeOrigin: true,
        secure: false,
      },
      '/api': {
        target: 'https://localhost:7083',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
