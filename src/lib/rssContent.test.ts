import { describe, expect, it } from 'vite-plus/test'

import { absolutizeHtmlUrls, resolveFeedUrl } from './rssContent'

const context = {
  assets: { 'why-not-both.gif': '/_astro/why-not-both.abc123.gif' },
  pageUrl: 'https://nerdcowboy.com/blog/pretty-vs-usable/',
}

describe('feed url resolving', () => {
  it('prefixes root-relative URLs with the site origin', () => {
    expect(resolveFeedUrl('/blog/foo/', context)).toBe(
      'https://nerdcowboy.com/blog/foo/'
    )
  })

  it('maps post-folder images to their built URLs', () => {
    expect(resolveFeedUrl('./why-not-both.gif', context)).toBe(
      'https://nerdcowboy.com/_astro/why-not-both.abc123.gif'
    )
    expect(resolveFeedUrl('why-not-both.gif', context)).toBe(
      'https://nerdcowboy.com/_astro/why-not-both.abc123.gif'
    )
  })

  it('resolves other relative URLs against the post URL', () => {
    expect(resolveFeedUrl('../sliding-underlined-links/', context)).toBe(
      'https://nerdcowboy.com/blog/sliding-underlined-links/'
    )
    expect(resolveFeedUrl('#usability', context)).toBe(
      'https://nerdcowboy.com/blog/pretty-vs-usable/#usability'
    )
  })

  it('gives protocol-relative URLs https', () => {
    expect(resolveFeedUrl('//cdn.example.com/x.png', context)).toBe(
      'https://cdn.example.com/x.png'
    )
  })

  it('leaves absolute, mailto, and data URLs alone', () => {
    expect(resolveFeedUrl('https://example.com/x', context)).toBe(
      'https://example.com/x'
    )
    expect(resolveFeedUrl('mailto:a@b.com', context)).toBe('mailto:a@b.com')
    expect(resolveFeedUrl('data:image/png;base64,AA', context)).toBe(
      'data:image/png;base64,AA'
    )
  })
})

describe('feed html url absolutizing', () => {
  it('rewrites href and src in double and single quotes', () => {
    const html =
      '<p><a href="/blog/foo/">Foo</a><img src=\'./why-not-both.gif\' alt=""></p>'
    expect(absolutizeHtmlUrls(html, context)).toBe(
      '<p><a href="https://nerdcowboy.com/blog/foo/">Foo</a><img src=\'https://nerdcowboy.com/_astro/why-not-both.abc123.gif\' alt=""></p>'
    )
  })

  it('rewrites every srcset candidate', () => {
    const html = '<img srcset="/a.png 1x, //cdn.example.com/b.png 2x">'
    expect(absolutizeHtmlUrls(html, context)).toBe(
      '<img srcset="https://nerdcowboy.com/a.png 1x, https://cdn.example.com/b.png 2x">'
    )
  })

  it('rewrites video poster attributes', () => {
    const html = '<video poster="./why-not-both.gif" src="/clip.mp4"></video>'
    expect(absolutizeHtmlUrls(html, context)).toBe(
      '<video poster="https://nerdcowboy.com/_astro/why-not-both.abc123.gif" src="https://nerdcowboy.com/clip.mp4"></video>'
    )
  })

  it('matches attribute names case-insensitively and keeps their case', () => {
    const html = '<IMG SRC="/a.png" SRCSET="/a.png 1x, /b.png 2x">'
    expect(absolutizeHtmlUrls(html, context)).toBe(
      '<IMG SRC="https://nerdcowboy.com/a.png" SRCSET="https://nerdcowboy.com/a.png 1x, https://nerdcowboy.com/b.png 2x">'
    )
  })

  it('rewrites single-quoted srcset candidates', () => {
    const html = "<img srcset='./why-not-both.gif 1x, /b.png 2x'>"
    expect(absolutizeHtmlUrls(html, context)).toBe(
      "<img srcset='https://nerdcowboy.com/_astro/why-not-both.abc123.gif 1x, https://nerdcowboy.com/b.png 2x'>"
    )
  })

  it('leaves empty and whitespace-only URLs empty', () => {
    expect(resolveFeedUrl('', context)).toBe('')
    expect(resolveFeedUrl('   ', context)).toBe('')
    expect(absolutizeHtmlUrls('<a href="">x</a><img src="  ">', context)).toBe(
      '<a href="">x</a><img src="">'
    )
  })

  it('leaves absolute URLs and non-URL attributes alone', () => {
    const html = '<a href="https://example.com/x" data-src="/nope">x</a>'
    expect(absolutizeHtmlUrls(html, context)).toBe(html)
  })
})
