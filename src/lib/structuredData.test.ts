import type { CollectionEntry } from 'astro:content'
import { describe, expect, it, vi } from 'vite-plus/test'

import type { StructuredNode } from './structuredData'
import { buildStructuredData } from './structuredData'

vi.mock(import('astro:content'), () => ({
  getCollection: vi.fn<() => Promise<Array<CollectionEntry<'blog'>>>>(),
}))

const SITE = 'https://nerdcowboy.com/'

const parseGraph = (json: string): Array<StructuredNode> =>
  (JSON.parse(json) as { '@graph': Array<StructuredNode> })['@graph']

describe('buildStructuredData', () => {
  it('describes Brent and the site on every page', () => {
    const graph = parseGraph(buildStructuredData(SITE, null))
    expect(graph.map((node) => node['@type'])).toStrictEqual([
      'Person',
      'WebSite',
    ])
    expect(graph[0]).toMatchObject({
      '@id': 'https://nerdcowboy.com/#person',
      jobTitle: 'Tech Lead',
      name: 'Brent Larson',
      sameAs: expect.arrayContaining(['https://github.com/NerdCowboy']),
      worksFor: { name: 'Hearst Magazines' },
    })
    expect(graph[1]).toMatchObject({
      publisher: { '@id': 'https://nerdcowboy.com/#person' },
    })
  })

  it('adds a BlogPosting authored by Brent for articles', () => {
    const graph = parseGraph(
      buildStructuredData(SITE, {
        datePublished: '2022-03-02',
        description: 'Pictures inside',
        image: 'https://nerdcowboy.com/hero.png',
        title: 'With images',
        url: 'https://nerdcowboy.com/blog/with-images/',
      })
    )
    expect(graph[2]).toMatchObject({
      '@type': 'BlogPosting',
      author: { '@id': 'https://nerdcowboy.com/#person' },
      datePublished: '2022-03-02',
      headline: 'With images',
      mainEntityOfPage: 'https://nerdcowboy.com/blog/with-images/',
    })
  })

  it('escapes < so content cannot close the script tag', () => {
    const json = buildStructuredData(SITE, {
      datePublished: '2022-03-02',
      description: '</script><script>alert(1)</script>',
      image: '',
      title: 'Sneaky',
      url: SITE,
    })
    expect(json).not.toContain('</script>')
    expect(parseGraph(json)[2]).toMatchObject({
      description: '</script><script>alert(1)</script>',
    })
  })
})
