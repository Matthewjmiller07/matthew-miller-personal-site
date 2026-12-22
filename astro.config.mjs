// astro.config.mjs
import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';
import netlify from '@astrojs/netlify';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  adapter: netlify({ mode: 'functions' }),
  site: 'https://theothermatthewmiller.com',
  integrations: [
    tailwind(),
    react(),
    sitemap({
      filter: (page) =>
        !page.includes('/aaron-33-film') &&
        !page.includes('/family') &&
        !page.includes('/parasha-books') &&
        !page.includes('/dweck-sukkot-picks') &&
        !page.includes('/desk') &&
        !page.includes('/everything') &&
        !page.includes('/warmhouse/for') &&
        !page.includes('/warmhouse/tracker') &&
        !page.includes('/bible-maps/tracker') &&
        !page.includes('/aptonyms/certificate/review') &&
        !page.includes('/aptonyms/certificate/invite') &&
        !page.includes('/ross/kit'),
    })
  ],
  vite: {
    build: {
      rollupOptions: {
        external: ['node-html-parser'],
      },
    },
    optimizeDeps: {
      include: ['three', 'react-is', 'recharts', 'leaflet'],
      exclude: ['@react-three/fiber']
    }
  }
});