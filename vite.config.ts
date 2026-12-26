import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

import { cloudflare } from "@cloudflare/vite-plugin";

export default defineConfig({
  define: { __BUILD_TIME__: JSON.stringify(new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC') },
  plugins: [VitePWA({
    registerType: 'autoUpdate',
    manifest: {
      name: 'Chessy — Chess vs Computer',
      short_name: 'Chessy',
      description: 'Play chess against the computer. Works offline.',
      start_url: '/',
      display: 'standalone',
      orientation: 'any',
      background_color: '#2C2C2C',
      theme_color: '#2C2C2C',
      icons: [
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
      ],
    },
    workbox: {
      globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,wasm}'],
      maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      skipWaiting: true,
      clientsClaim: true,
      cleanupOutdatedCaches: true,
    },
    devOptions: { enabled: true, type: 'module' },
  }), cloudflare()],
  worker: { format: 'es' },
  build: { target: 'es2020', sourcemap: true },
});