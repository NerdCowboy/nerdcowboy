import type { APIContext } from 'astro'
import rss from '@astrojs/rss'

import { SITE_DESCRIPTION, SITE_TITLE } from '../consts'
import { blogSlug, getBlogPostsSorted } from './articles'
import { renderPostHtml } from './renderPostHtml'

const descriptionOrEmpty = (
  primary: string | undefined,
  secondary: string | undefined
): string => {
  if (typeof primary === 'string' && primary.length > 0) {
    return primary
  }
  if (typeof secondary === 'string' && secondary.length > 0) {
    return secondary
  }
  return ''
}

export const buildRssFeed = async (
  context: Readonly<APIContext>
): Promise<Response> => {
  const posts = await getBlogPostsSorted()

  const { site } = context
  if (!site) {
    throw new TypeError('Site URL is not configured in astro.config')
  }

  const siteOrigin = site.origin

  const items = await Promise.all(
    posts.map(async (post) => {
      const description = descriptionOrEmpty(
        post.data.description,
        post.data.subtitle
      )
      const content = await renderPostHtml(post, siteOrigin)

      const item: {
        categories?: Array<string>
        content: string
        description: string
        link: string
        pubDate: Date
        title: string
      } = {
        content,
        description,
        link: blogSlug(post),
        pubDate: post.data.date,
        title: post.data.title,
      }
      const { tags } = post.data
      if (typeof tags === 'string' && tags.length > 0) {
        item.categories = tags.split(',').map((tag) => tag.trim())
      }
      return item
    })
  )

  return rss({
    description: SITE_DESCRIPTION,
    items,
    site,
    title: SITE_TITLE,
  })
}
