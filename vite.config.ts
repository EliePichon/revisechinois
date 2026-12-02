import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const blue = '#3b6fd8';

export default defineConfig({
  base: '/revisechinois/',
  plugins: [
    svelte(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'ReviseChinois',
        short_name: 'ReviseChinois',
        description: 'Révision hanzi ⇄ pinyin (HSK 3.0)',
        lang: 'fr',
        display: 'standalone',
        theme_color: blue,
        background_color: blue,
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      // Precache everything, HSK data included (~1.3 MB): the app works fully offline.
      workbox: { globPatterns: ['**/*.{js,css,html,json,png,svg}'] },
    }),
  ],
});
