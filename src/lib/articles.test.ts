import type { CollectionEntry } from 'astro:content'
import { getCollection } from 'astro:content'
import { describe, expect, it, vi } from 'vite-plus/test'

import {
  blogSlug,
  getBlogPostsSorted,
  pageRouteSlug,
  toArticlePreview,
} from './articles'

vi.mock(import('astro:content'), () => ({
  getCollection: vi.fn<() => Promise<Array<CollectionEntry<'blog'>>>>(),
}))

const blogPost = (
  id: string,
  data: Readonly<Partial<CollectionEntry<'blog'>['data']>> = {}
): CollectionEntry<'blog'> => ({
  collection: 'blog',
  data: { date: new Date(2020, 9, 17), title: id, ...data },
  id,
})

const page = (id: string): CollectionEntry<'pages'> => ({
  collection: 'pages',
  data: { title: id },
  id,
})

describe('article routes', () => {
  it('links blog posts under /blog/ with a trailing slash', () => {
    expect(blogSlug(blogPost('pretty-vs-usable'))).toBe(
      '/blog/pretty-vs-usable/'
    )
  })

  it('drops a trailing /index from page ids', () => {
    expect(pageRouteSlug(page('about/index'))).toBe('about')
    expect(pageRouteSlug(page('about/uses'))).toBe('about/uses')
    expect(pageRouteSlug(page('index-of-things'))).toBe('index-of-things')
  })
})

describe('article previews', () => {
  it('maps a post to its preview with a readable date', () => {
    expect(
      toArticlePreview(
        blogPost('pretty-vs-usable', {
          description: 'Why not both?',
          subtitle: 'A UX story',
          title: 'Pretty vs Usable',
        })
      )
    ).toStrictEqual({
      date: 'October 17, 2020',
      description: 'Why not both?',
      id: 'pretty-vs-usable',
      slug: '/blog/pretty-vs-usable/',
      subtitle: 'A UX story',
      title: 'Pretty vs Usable',
    })
  })
})

describe('sorted blog posts', () => {
  it('returns the blog collection newest first', async () => {
    vi.mocked(getCollection).mockResolvedValue([
      blogPost('old', { date: new Date(2019, 0, 1) }),
      blogPost('new', { date: new Date(2022, 0, 1) }),
    ])
    const posts = await getBlogPostsSorted()
    expect(posts.map((post) => post.id)).toStrictEqual(['new', 'old'])
    expect(getCollection).toHaveBeenCalledWith('blog')
  })
})
