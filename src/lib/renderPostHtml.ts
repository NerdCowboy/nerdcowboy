import type { CollectionEntry } from 'astro:content'

import { marked } from 'marked'

import { absolutizeHtmlUrls } from './rssContent'

const stripMdxImports = (body: string): string =>
  body
    .split('\n')
    .filter((line) => !/^\s*import\s+/u.test(line))
    .join('\n')

const codePenIframe = (codePenId: string): string =>
  `<iframe src="https://codepen.io/embed/${codePenId}?default-tab=result" title="CodePen ${codePenId}" loading="lazy" style="width:100%;height:400px;border:0"></iframe>`

const codePenIdFromTag = (tag: string): string | null => {
  const idMatch = /codePenId=["'](?<id>[^"']+)["']/u.exec(tag)
  if (idMatch === null) {
    return null
  }
  const { groups } = idMatch
  if (!groups) {
    return null
  }
  const { id } = groups
  if (!id) {
    return null
  }
  return id
}

const embedCodePens = (body: string): string =>
  body.replaceAll(
    /<CodePen\s+codePenId=["'](?<id>[^"']+)["']\s*\/>/gu,
    (tag: string) => {
      const codePenId = codePenIdFromTag(tag)
      if (codePenId === null) {
        return tag
      }
      return codePenIframe(codePenId)
    }
  )

const bodyFromPost = (post: Readonly<CollectionEntry<'blog'>>): string => {
  if (typeof post.body === 'string') {
    return post.body
  }
  return ''
}

/** Turn MDX post body into RSS-friendly HTML (no Astro Container). */
export const renderPostHtml = async (
  post: Readonly<CollectionEntry<'blog'>>,
  siteOrigin: string
): Promise<string> => {
  const prepared = embedCodePens(stripMdxImports(bodyFromPost(post)))
  const html = await marked.parse(prepared, { async: true, gfm: true })
  return absolutizeHtmlUrls(html, siteOrigin)
}
