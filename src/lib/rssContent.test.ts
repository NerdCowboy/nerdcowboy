import { describe, expect, it } from 'vite-plus/test'

import { absolutizeHtmlUrls } from './rssContent'

describe('rss html url absolutizing', () => {
  it('prefixes root-relative href and src with the site origin', () => {
    const html =
      '<p><a href="/blog/foo/">Foo</a><img src="/basic-underline.png" alt=""></p>'
    expect(absolutizeHtmlUrls(html, 'https://nerdcowboy.com/')).toBe(
      '<p><a href="https://nerdcowboy.com/blog/foo/">Foo</a><img src="https://nerdcowboy.com/basic-underline.png" alt=""></p>'
    )
  })

  it('leaves absolute URLs alone', () => {
    const html = '<a href="https://example.com/x">x</a>'
    expect(absolutizeHtmlUrls(html, 'https://nerdcowboy.com')).toBe(html)
  })
})
