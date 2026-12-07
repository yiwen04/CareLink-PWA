import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      // Caching: the default generateSW setup only precaches the built static
      // files (js/css/html) and serves index.html for page navigations.
      // There is deliberately NO runtimeCaching, so Supabase auth, rpc
      // (e.g. get_my_donations), storage and Edge Function responses always
      // go to the network and are never stored. Keep it that way.
      devOptions: {
        enabled: true,
      },
      manifest: {
        name: 'CareLink PWA',
        short_name: 'CareLink',
        description: 'Monthly support and live needs for the home',
        theme_color: '#2A2A6E',
        background_color: '#F3F0FB',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})