import type { CollectionEntry } from 'astro:content'

import { getCollection } from 'astro:content'

import type { ArticlePreviewItem } from '../components/ArticleCard'
import { isPublishedBlogId } from './blogFilters'

export const isPublishedBlogEntry = (
  entry: Readonly<CollectionEntry<'blog'>>
): boolean => isPublishedBlogId(entry.id)

export const blogSlug = (entry: Readonly<CollectionEntry<'blog'>>): string =>
  `/blog/${entry.id}/`

export const pageSlug = (entry: Readonly<CollectionEntry<'pages'>>): string => {
  const id = entry.id.replace(/\/index$/u, '')
  return `/${id}/`
}

export const toArticlePreview = (
  entry: Readonly<CollectionEntry<'blog'>>
): ArticlePreviewItem => ({
  date: entry.data.date.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }),
  description: entry.data.description,
  id: entry.id,
  slug: blogSlug(entry),
  subtitle: entry.data.subtitle,
  title: entry.data.title,
})

export const getBlogPostsSorted = async (): Promise<
  Array<CollectionEntry<'blog'>>
> => {
  const posts = await getCollection('blog', isPublishedBlogEntry)
  return posts.toSorted(
    (left, right) => right.data.date.valueOf() - left.data.date.valueOf()
  )
}
