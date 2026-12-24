import { defineConfig } from 'astro/config'
import mdx from '@astrojs/mdx'
import react from '@astrojs/react'
import sitemap from '@astrojs/sitemap'
import svgr from 'vite-plugin-svgr'

const UNLISTED_PATHS = new Set(['/404/', '/contact/thanks/'])

export default defineConfig({
  // Astro 7 defaults to JSX whitespace handling, which strips spaces between inline elements.
  compressHTML: true,
  integrations: [
    react(),
    mdx(),
    sitemap({
      filter: (page) => !UNLISTED_PATHS.has(new URL(page).pathname),
    }),
  ],
  markdown: {
    shikiConfig: {
      theme: 'night-owl',
      wrap: true,
    },
  },
  redirects: {
    '/my-design-process': '/blog/my-design-process/',
  },
  site: 'https://nerdcowboy.com',
  vite: {
    // Vite's default transformer (PostCSS) doesn't add vendor prefixes; Lightning CSS does.
    css: {
      transformer: 'lightningcss',
    },
    plugins: [svgr()],
  },
})
