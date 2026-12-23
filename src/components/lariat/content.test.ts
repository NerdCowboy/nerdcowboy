import type { CollectionEntry } from 'astro:content'
import { getCollection } from 'astro:content'
import { describe, expect, it, vi } from 'vite-plus/test'

import {
  clientLogos,
  getLatestPosts,
  navLinks,
  phone,
  socialIcons,
  socialLinks,
  testimonials,
} from './content'

vi.mock(import('astro:content'), () => ({
  getCollection: vi.fn<() => Promise<Array<CollectionEntry<'blog'>>>>(),
}))
vi.mock(import('../../media/svgs/cvs-health-logo.svg?react'), () => ({
  default: (): null => null,
}))
vi.mock(import('../../media/svgs/hearst-logo.svg?react'), () => ({
  default: (): null => null,
}))
vi.mock(import('../../media/svgs/tivity-health-logo.svg?react'), () => ({
  default: (): null => null,
}))
vi.mock(import('../../media/svgs/walmart-logo.svg?react'), () => ({
  default: (): null => null,
}))

const blogPost = (id: string, day: number): CollectionEntry<'blog'> => ({
  collection: 'blog',
  data: { date: new Date(2024, 0, day), title: id },
  id,
})

const stubPosts = (): void => {
  vi.mocked(getCollection).mockResolvedValue([
    blogPost('oldest', 1),
    blogPost('newest', 5),
    blogPost('middle', 3),
    blogPost('newer', 4),
    blogPost('older', 2),
  ])
}

describe('getLatestPosts', () => {
  it('previews the three newest posts by default', async () => {
    stubPosts()
    const latest = await getLatestPosts()
    expect(latest.map((post) => post.slug)).toStrictEqual([
      '/blog/newest/',
      '/blog/newer/',
      '/blog/middle/',
    ])
  })

  it('takes a custom count, capped at the posts available', async () => {
    stubPosts()
    await expect(getLatestPosts(1)).resolves.toMatchObject([
      {
        date: 'January 5, 2024',
        id: 'newest',
        slug: '/blog/newest/',
        title: 'newest',
      },
    ])
    await expect(getLatestPosts(10)).resolves.toHaveLength(5)
  })
})

describe('site content', () => {
  it('has a glyph for every social link', () => {
    for (const { label } of socialLinks) {
      expect(socialIcons[label].d).not.toBe('')
    }
  })

  it('links nav pages with trailing slashes', () => {
    for (const { href } of navLinks) {
      expect(href).toMatch(/^\/[a-z]+\/$/u)
    }
  })

  it('dials the same number the label spells out', () => {
    expect(phone.href).toBe(`tel:1-${phone.digits}`)
  })

  it('names every client logo and gives every quote an avatar', () => {
    expect(clientLogos.map(({ name }) => name)).toStrictEqual([
      'Walmart',
      'Hearst',
      'Tivity Health',
      'CVS Health',
    ])
    for (const { avatar, quote } of Object.values(testimonials)) {
      expect(avatar).toBeTruthy()
      expect(quote).not.toBe('')
    }
  })
})
