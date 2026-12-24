import { expect, test } from './fixtures'

declare global {
  var playingMedia: Set<HTMLMediaElement>
}

test('theme menu follows the menu-button keyboard pattern', async ({
  page,
}) => {
  await page.goto('/')
  const toggle = page.getByRole('button', { name: /^Color theme:/u })
  await toggle.focus()
  await page.keyboard.press('Enter')
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('menuitemradio', { checked: true })).toBeFocused()

  await page.getByRole('menuitemradio', { name: 'Dark' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(toggle).toHaveAttribute('aria-label', 'Color theme: Dark')
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(toggle).toBeFocused()

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('the cowbell producer can be stopped', async ({ page }) => {
  // Headless Chromium can't decode AAC, so media playback is simulated.
  await page.addInitScript(() => {
    const playing = new Set<HTMLMediaElement>()
    Object.assign(globalThis, { playingMedia: playing })
    HTMLMediaElement.prototype.play = async function play(
      this: HTMLMediaElement
    ): Promise<void> {
      playing.add(this)
      await Promise.resolve()
    }
    HTMLMediaElement.prototype.pause = function pause(
      this: HTMLMediaElement
    ): void {
      playing.delete(this)
    }
  })
  // The one-shot hit clip ends on its own in real life, so leave it out.
  const playingSequence = async (): Promise<Array<string>> =>
    await page.evaluate(() =>
      playingMedia
        .values()
        .map((media) => media.currentSrc || media.src)
        .filter((src) => !src.includes('cowbell-hit'))
        .toArray()
    )
  await page.goto('/')
  const cowbell = page.getByRole('link', { name: /480-COWBELL/u })
  const producer = page.locator('.lr-producer')
  const stop = page.getByRole('button', { name: 'Stop the cowbell' })
  await expect(producer).toHaveAttribute('inert', '')

  await cowbell.click()
  await expect(cowbell).toHaveClass(/is-ringing/u)
  await cowbell.click({ delay: 300 })
  await expect(producer).toHaveClass(/is-in/u)
  await expect(producer).not.toHaveAttribute('inert')
  // The voice clip never ends here, so the song starts from its fallback timer.
  await expect
    .poll(playingSequence, { timeout: 5000 })
    .toContainEqual(expect.stringMatching(/\/cowbell\.[\w-]+\.m4a$/u))

  await stop.click()
  await expect(producer).not.toHaveClass(/is-in/u)
  await expect(producer).toHaveAttribute('inert', '')
  await expect(cowbell).toBeFocused()
  expect(await playingSequence()).toStrictEqual([])
})

test('the footer desert takes the pointer under the CTA', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await page.locator('.lr-campfire').hover()
  await page.locator('.lr-cactus-hit').hover()
  await expect(page.locator('[data-waving-cactus]')).toHaveClass(/is-waving/u)
})
