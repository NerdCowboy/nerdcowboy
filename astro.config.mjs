import { defineConfig } from 'astro/config'
import mdx from '@astrojs/mdx'
import path from 'node:path'
import react from '@astrojs/react'
import sitemap from '@astrojs/sitemap'
import svgr from 'vite-plugin-svgr'

const projectRoot = import.meta.dirname

export default defineConfig({
  // Astro 7 defaults to JSX whitespace handling, which strips spaces between inline elements.
  compressHTML: true,
  integrations: [react(), mdx(), sitemap()],
  markdown: {
    shikiConfig: {
      theme: 'night-owl',
      wrap: true,
    },
  },
  site: 'https://nerdcowboy.com',
  trailingSlash: 'always',
  vite: {
    css: {
      preprocessorOptions: {
        scss: {
          additionalData: `@import "${path
            .join(projectRoot, 'src/styles/resources.scss')
            .replaceAll('\\', '/')}";\n`,
          loadPaths: [
            path.join(projectRoot, 'node_modules'),
            path.join(projectRoot, 'src/styles'),
          ],
        },
      },
    },
    plugins: [svgr()],
    resolve: {
      alias: {
        '@': path.resolve(projectRoot, 'src'),
      },
    },
  },
})
