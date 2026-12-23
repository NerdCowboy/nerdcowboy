import { describe, expect, it } from 'vite-plus/test'

import { CAREER_START_YEAR, DEFAULT_OG_IMAGE, REPO, SITE_URL } from './consts'

describe('site constants', () => {
  it('points at the production site and a root-relative OG image', () => {
    expect(new URL(SITE_URL).origin).toBe(SITE_URL)
    expect(DEFAULT_OG_IMAGE).toMatch(/^\/.+\.png$/u)
  })

  it('builds edit links from the repo base URL', () => {
    expect(new URL(REPO.editContentPath, REPO.baseUrl).href).toBe(
      'https://github.com/NerdCowboy/nerdcowboy/edit/master/content'
    )
  })

  it('starts the career in a past year', () => {
    expect(CAREER_START_YEAR).toBeLessThan(new Date().getFullYear())
  })
})
