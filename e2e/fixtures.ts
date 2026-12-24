import { test as base } from '@playwright/test'

// Third-party embeds (CodePen) block headless browsers, so every request off
// the preview server gets an empty page instead.
export const test = base.extend({
  page: async ({ baseURL, page }, provide) => {
    const { origin } = new URL(baseURL ?? 'http://localhost')
    await page.route(
      (url) => url.origin !== origin,
      async (route) => {
        await route.fulfill({ body: '', contentType: 'text/html' })
      }
    )
    await provide(page)
  },
})

export { expect } from '@playwright/test'
