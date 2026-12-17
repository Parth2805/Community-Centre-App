import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// Branding is read from .env (VITE_COMMUNITY_NAME). Keep in sync with src/lib/config.js.
const name = process.env.VITE_COMMUNITY_NAME || 'Our Community'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      // Custom service worker (src/sw.js) — needed so we can handle
      // Web Push ('push' / 'notificationclick') for new-post alerts.
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      navigateFallback: '/index.html',
      includeAssets: ['icon.svg'],
      manifest: {
        name,
        short_name: name.length > 12 ? 'Community' : name,
        description: 'News, events, polls and RSVPs for our community.',
        theme_color: '#7c2d12',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          { src: 'icon-180.png', sizes: '180x180', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' },
        ],
      },
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
      },
    }),
  ],
})
