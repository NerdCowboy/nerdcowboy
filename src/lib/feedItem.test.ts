import { describe, expect, it } from 'vite-plus/test'

import { toFeedItem } from './feedItem'
import { mdxToFeedHtml } from './renderPostHtml'

const date = new Date(2020, 9, 17)

describe('rss feed items', () => {
  it('builds an item with absolute content links and categories', async () => {
    const link = '/blog/pretty-vs-usable/'
    const content = await mdxToFeedHtml(
      "import x from 'y'\n\n![Meme](./why-not-both.gif)\n\n[Next](../sliding-underlined-links/)",
      {
        assets: { 'why-not-both.gif': '/_astro/why-not-both.abc.webp' },
        pageUrl: new URL(link, 'https://nerdcowboy.com').href,
      }
    )
    const item = toFeedItem(
      {
        date,
        description: 'Why not both?',
        subtitle: 'Ignored',
        tags: 'ux, design',
        title: 'Pretty vs Usable',
      },
      link,
      content
    )
    expect(item).toMatchObject({
      categories: ['ux', 'design'],
      description: 'Why not both?',
      link,
      pubDate: date,
      title: 'Pretty vs Usable',
    })
    expect(item.content).toContain(
      'src="https://nerdcowboy.com/_astro/why-not-both.abc.webp"'
    )
    expect(item.content).toContain(
      'href="https://nerdcowboy.com/blog/sliding-underlined-links/"'
    )
    expect(item.content).not.toContain('import x')
  })

  it('falls back to the subtitle and omits empty categories', () => {
    const item = toFeedItem(
      {
        date,
        description: '',
        subtitle: 'A subtitle',
        tags: ' , ',
        title: 'T',
      },
      '/blog/t/',
      ''
    )
    expect(item.description).toBe('A subtitle')
    expect(item).not.toHaveProperty('categories')
  })

  it('uses an empty description when there is neither', () => {
    expect(toFeedItem({ date, title: 'T' }, '/blog/t/', '').description).toBe(
      ''
    )
  })
})
