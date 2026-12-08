import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // De backend heeft (nog) geen CORS; via deze proxy praat de browser alleen met Vite.
    proxy: {
      // De auth-routes van de backend beginnen zelf al met /api/auth, dus hier /api niet weghalen.
      // Moet boven '/api' staan: Vite neemt de eerste regel die past.
      '/api/auth': {
        target: 'http://localhost:5100',
      },
      '/api': {
        target: 'http://localhost:5100', // poort uit launchSettings.json van SmartHome.Api
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
