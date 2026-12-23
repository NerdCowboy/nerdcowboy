import type { ImageMetadata } from 'astro'
import type { CollectionEntry } from 'astro:content'
import { getImage } from 'astro:assets'
import { getCollection } from 'astro:content'
import { describe, expect, it, vi } from 'vite-plus/test'

import { buildRssFeed } from './buildRssFeed'

const hero: ImageMetadata = {
  format: 'png',
  height: 600,
  src: '/@fs/content/blog/with-images/hero.png',
  width: 800,
}

vi.mock(import('astro:content'), () => ({
  getCollection: vi.fn<() => Promise<Array<CollectionEntry<'blog'>>>>(),
}))
vi.mock(import('astro:assets'), () => ({
  getImage: vi.fn<typeof getImage>(),
}))
vi.mock(import('./postAssets'), () => ({
  postAssetUrls: (postId: string): Record<string, string> => {
    if (postId !== 'with-images') {
      return {}
    }
    return {
      'hero.png': '/raw/hero.png',
      'notes.gif': '/raw/notes.gif',
    }
  },
  postImages: (postId: string): Record<string, ImageMetadata> => {
    if (postId !== 'with-images') {
      return {}
    }
    return { 'hero.png': hero }
  },
}))

const posts: Array<CollectionEntry<'blog'>> = [
  {
    body: '![Hero](./hero.png)\n\n![Notes](notes.gif)\n\n[Home](/)',
    collection: 'blog',
    data: {
      date: new Date(2022, 2, 2),
      description: 'Pictures inside',
      tags: 'ux, css',
      title: 'With images',
    },
    id: 'with-images',
  },
  {
    collection: 'blog',
    data: { date: new Date(2020, 0, 1), title: 'No body' },
    id: 'no-body',
  },
]

const feedXml = async (): Promise<string> => {
  vi.mocked(getCollection).mockResolvedValue(posts)
  vi.mocked(getImage).mockResolvedValue({
    attributes: {},
    options: { src: hero },
    rawOptions: { src: hero },
    src: '/_astro/hero.abc.webp',
    srcSet: { attribute: '', values: [] },
  })
  const response = await buildRssFeed({
    site: new URL('https://nerdcowboy.com'),
  })
  return await response.text()
}

describe('rss feed', () => {
  it('lists posts newest first with site metadata', async () => {
    const xml = await feedXml()
    expect(xml).toContain('<title>Nerd Cowboy</title>')
    expect(xml.indexOf('With images')).toBeLessThan(xml.indexOf('No body'))
    expect(xml).toContain(
      '<link>https://nerdcowboy.com/blog/with-images/</link>'
    )
    expect(xml).toContain('<category>ux</category><category>css</category>')
  })

  it('points post images at the same optimized files as the page', async () => {
    const xml = await feedXml()
    expect(getImage).toHaveBeenCalledWith({ src: hero })
    expect(xml).toContain('https://nerdcowboy.com/_astro/hero.abc.webp')
    expect(xml).toContain('https://nerdcowboy.com/raw/notes.gif')
    expect(xml).not.toContain('/raw/hero.png')
  })

  it('fails loudly when the site URL is missing', async () => {
    vi.mocked(getCollection).mockResolvedValue(posts)
    await expect(buildRssFeed({})).rejects.toThrow(
      'Site URL is not configured in astro.config'
    )
  })
})
