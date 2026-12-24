import { AxeBuilder } from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const PAGES = [
  '/',
  '/about/',
  '/blog/',
  '/blog/my-design-process/',
  '/blog/pretty-vs-usable/',
  '/blog/sliding-underlined-links/',
  '/contact/',
  '/contact/thanks/',
  '/uses/',
]

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

// Collects uncaught exceptions and console errors for the page's lifetime.
const watchErrors = (page: Page): Array<string> => {
  const errors: Array<string> = []
  page.on('pageerror', (error) => {
    errors.push(error.message)
  })
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text())
    }
  })
  return errors
}

const axeViolations = async (page: Page): Promise<Array<string>> => {
  // CodePen embeds are third-party documents we can't fix.
  const results = await new AxeBuilder({ page })
    .withTags(WCAG_TAGS)
    .exclude('iframe')
    .analyze()
  return results.violations.map(
    (violation) =>
      `${violation.id}: ${violation.nodes.map((node) => node.target.join(' ')).join(', ')}`
  )
}

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`${colorScheme} mode`, () => {
    test.use({ colorScheme })

    for (const path of PAGES) {
      test(`${path} renders without errors or axe violations`, async ({
        page,
      }) => {
        const errors = watchErrors(page)
        await page.goto(path)
        await expect(page.locator('html')).toHaveAttribute(
          'data-theme',
          colorScheme
        )
        expect(await axeViolations(page)).toStrictEqual([])
        expect(errors).toStrictEqual([])
      })
    }
  })
}

test('unknown URLs get the 404 page, unindexed', async ({ page }) => {
  const response = await page.request.get('/no-such-page/')
  expect(response.status()).toBe(404)
  await page.goto('/no-such-page/')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    /noindex/u
  )
  expect(await axeViolations(page)).toStrictEqual([])
})
