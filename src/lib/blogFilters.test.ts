import { describe, expect, it } from 'vite-plus/test'

import { isPublishedBlogId } from './blogFilters'

describe('published blog id filter', () => {
  it('excludes drafts folder entries', () => {
    expect(isPublishedBlogId('drafts/we-cant-do-that')).toBe(false)
  })

  it('keeps published posts', () => {
    expect(isPublishedBlogId('sliding-underlined-links')).toBe(true)
  })
})
