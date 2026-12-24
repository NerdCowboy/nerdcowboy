import type { CollectionEntry } from 'astro:content'
import { getCollection } from 'astro:content'
import { describe, expect, it, vi } from 'vite-plus/test'

import { buildLlmsTxt } from './buildLlmsTxt'

vi.mock(import('astro:content'), () => ({
  getCollection: vi.fn<() => Promise<Array<CollectionEntry<'blog'>>>>(),
}))

const posts: Array<CollectionEntry<'blog'>> = [
  {
    collection: 'blog',
    data: { date: new Date(2020, 0, 1), subtitle: 'Older', title: 'Old post' },
    id: 'old-post',
  },
  {
    collection: 'blog',
    data: {
      date: new Date(2022, 2, 2),
      description: 'Newest thoughts',
      title: 'New post',
    },
    id: 'new-post',
  },
  {
    collection: 'blog',
    data: { date: new Date(2019, 0, 1), title: 'Bare post' },
    id: 'bare-post',
  },
]

const llmsText = async (): Promise<string> => {
  vi.mocked(getCollection).mockResolvedValue(posts)
  const response = await buildLlmsTxt({
    site: new URL('https://nerdcowboy.com'),
  })
  return await response.text()
}

describe('llms.txt', () => {
  it('starts with the site title and summary', async () => {
    const text = await llmsText()
    expect(
      text.startsWith('# Nerd Cowboy\n\n> Brent Larson is a Tech Lead')
    ).toBe(true)
    expect(text).toContain('- [About](https://nerdcowboy.com/about/)')
  })

  it('lists posts newest first with their description or subtitle', async () => {
    const text = await llmsText()
    expect(text.indexOf('New post')).toBeLessThan(text.indexOf('Old post'))
    expect(text).toContain(
      '- [New post](https://nerdcowboy.com/blog/new-post/): Newest thoughts'
    )
    expect(text).toContain(
      '- [Old post](https://nerdcowboy.com/blog/old-post/): Older'
    )
    expect(text).toContain(
      '- [Bare post](https://nerdcowboy.com/blog/bare-post/)\n'
    )
  })

  it('links the feed and social profiles as optional context', async () => {
    const text = await llmsText()
    expect(text).toContain('- [RSS feed](https://nerdcowboy.com/rss.xml)')
    expect(text).toContain('- [GitHub](https://github.com/NerdCowboy)')
  })

  it('serves plain text', async () => {
    vi.mocked(getCollection).mockResolvedValue(posts)
    const response = await buildLlmsTxt({
      site: new URL('https://nerdcowboy.com'),
    })
    expect(response.headers.get('Content-Type')).toBe(
      'text/plain; charset=utf-8'
    )
  })

  it('fails loudly when the site URL is missing', async () => {
    await expect(buildLlmsTxt({})).rejects.toThrow(
      'Site URL is not configured in astro.config'
    )
  })
})
