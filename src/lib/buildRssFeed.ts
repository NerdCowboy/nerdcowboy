import type { APIContext } from 'astro'
import { getImage } from 'astro:assets'
import rss from '@astrojs/rss'

import { SITE_DESCRIPTION, SITE_TITLE } from '../consts'
import { blogSlug, getBlogPostsSorted } from './articles'
import { toFeedItem } from './feedItem'
import { postAssetUrls, postImages } from './postAssets'
import { renderPostHtml } from './renderPostHtml'

/** Same optimized files the post page serves (getImage with the page's defaults). */
const feedAssetUrls = async (
  postId: string
): Promise<Record<string, string>> => {
  const optimized = await Promise.all(
    Object.entries(postImages(postId)).map(async ([fileName, image]) => {
      const { src } = await getImage({ src: image })
      return [fileName, src] as const
    })
  )
  return { ...postAssetUrls(postId), ...Object.fromEntries(optimized) }
}

export const buildRssFeed = async (
  context: Readonly<Partial<Pick<APIContext, 'site'>>>
): Promise<Response> => {
  const posts = await getBlogPostsSorted()

  const { site } = context
  if (!site) {
    throw new TypeError('Site URL is not configured in astro.config')
  }

  const items = await Promise.all(
    posts.map(async (post) => {
      const link = blogSlug(post)
      const content = await renderPostHtml(post, {
        assets: await feedAssetUrls(post.id),
        pageUrl: new URL(link, site).href,
      })
      return toFeedItem(post.data, link, content)
    })
  )

  return rss({
    description: SITE_DESCRIPTION,
    items,
    site,
    title: SITE_TITLE,
  })
}
