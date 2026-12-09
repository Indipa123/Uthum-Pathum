// Standalone playground for the AI assistant layer.
// Run from the project root: npx nuxi dev ai-playground
import tailwindcss from '@tailwindcss/vite'
import { defineNuxtConfig } from 'nuxt/config'

export default defineNuxtConfig({
  extends: ['../ai-assistant'],
  css: ['../assets/css/main.css'], // reuse the store's styling (Tailwind-based)
  vite: { plugins: [tailwindcss()] },
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  app: {
    head: {
      title: 'Uthum Pathum · AI Assistant playground',
      link: [
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&display=swap' },
      ],
    },
  },
})
