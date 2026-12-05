import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // Relative base: the build works from any folder or sub-path (itch.io, GitHub Pages, a USB stick).
  base: './',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        manualChunks: (id) => (id.includes('node_modules/pixi') ? 'pixi' : undefined),
      },
    },
  },
  server: { host: true },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icon.svg', 'icons/*.png'],
      manifest: {
        name: 'Зірочки',
        short_name: 'Зірочки',
        description: 'Весела нескінченна гонка за зірочками для малюків',
        lang: 'uk',
        theme_color: '#46acff',
        background_color: '#46acff',
        display: 'fullscreen',
        orientation: 'landscape',
        start_url: '.',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Cache the hero sprites too, so the game works offline once loaded.
        globPatterns: ['**/*.{js,css,html,svg,png,webp,json,woff2,mp3}'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
      },
    }),
  ],
});
