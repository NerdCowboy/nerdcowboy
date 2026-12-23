import type { CollectionEntry } from 'astro:content'

import { getCollection } from 'astro:content'

import { formatPostDate, sortByDateDesc } from './posts'

export interface ArticlePreviewItem {
  id: string
  slug: string
  title: string
  subtitle?: string
  description?: string
  date?: string
}

export const blogSlug = (entry: Readonly<CollectionEntry<'blog'>>): string =>
  `/blog/${entry.id}/`

export const pageRouteSlug = (
  entry: Readonly<CollectionEntry<'pages'>>
): string => entry.id.replace(/\/index$/u, '')

export const toArticlePreview = (
  entry: Readonly<CollectionEntry<'blog'>>
): ArticlePreviewItem => ({
  date: formatPostDate(entry.data.date),
  description: entry.data.description,
  id: entry.id,
  slug: blogSlug(entry),
  subtitle: entry.data.subtitle,
  title: entry.data.title,
})

export const getBlogPostsSorted = async (): Promise<
  Array<CollectionEntry<'blog'>>
> => sortByDateDesc(await getCollection('blog'))
