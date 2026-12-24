import type { CollectionEntry } from 'astro:content'

import type { MatchGroups } from './replaceMatches'
import type { FeedUrlContext } from './rssContent'

import { marked } from 'marked'

import { CODEPEN_HEIGHT_PX, codePenEmbedUrl, codePenTitle } from './codePen'
import { replaceMatches } from './replaceMatches'
import { absolutizeHtmlUrls } from './rssContent'

interface Fence {
  marker: string
  rest: string
}

const FENCE = /^ {0,3}(?<marker>`{3,}|~{3,})(?<rest>.*)$/u
const IMPORT_START = /^import\s/u
const IMPORT_END = /(?:^import\s+|\sfrom\s+)["'][^"']+["'];?\s*$/u
const CODEPEN_TAG = /<CodePen\s(?<attributes>[^>]*?)\/>/gu
const JSX_ATTRIBUTE =
  /(?<name>[A-Za-z]+)=(?:"(?<double>[^"]*)"|'(?<single>[^']*)')/gu

const escapeAttribute = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')

const jsxAttributes = (source: string): Record<string, string> => {
  const attributes: Record<string, string> = {}
  for (const { groups = {} } of source.matchAll(JSX_ATTRIBUTE)) {
    const { double = '', name = '', single = double }: MatchGroups = groups
    attributes[name] = single
  }
  return attributes
}

const codePenIframe = (attributeSource: string): string => {
  const { codePenId = '', title = '' } = jsxAttributes(attributeSource)
  return `<iframe src="${codePenEmbedUrl(codePenId)}" title="${escapeAttribute(codePenTitle(codePenId, title))}" loading="lazy" width="100%" height="${CODEPEN_HEIGHT_PX}" style="width:100%;height:${CODEPEN_HEIGHT_PX}px;border:0"></iframe>`
}

const embedCodePens = (line: string): string =>
  replaceMatches(line, CODEPEN_TAG, ({ attributes = '' }) =>
    codePenIframe(attributes)
  )

const parseFence = (line: string): Fence | null => {
  const { groups } = FENCE.exec(line) ?? {}
  if (!groups) {
    return null
  }
  const { marker = '', rest = '' } = groups
  return { marker, rest }
}

/** CommonMark: same character, at least as long, and nothing but whitespace after it. */
const closesFence = (fence: Readonly<Fence>, openFence: string): boolean =>
  fence.marker.startsWith(openFence[0]) &&
  fence.marker.length >= openFence.length &&
  fence.rest.trim() === ''

/** Drop top-level MDX imports and swap CodePen tags for iframes, leaving fenced code untouched. */
export const prepareMdxForFeed = (body: string): string => {
  const kept: Array<string> = []
  let openFence = ''
  let inImport = false
  for (const line of body.split('\n')) {
    const fence = parseFence(line)
    if (inImport) {
      inImport = !IMPORT_END.test(line)
    } else if (openFence !== '') {
      if (fence !== null && closesFence(fence, openFence)) {
        openFence = ''
      }
      kept.push(line)
    } else if (fence !== null) {
      openFence = fence.marker
      kept.push(line)
    } else if (IMPORT_START.test(line)) {
      inImport = !IMPORT_END.test(line)
    } else {
      kept.push(embedCodePens(line))
    }
  }
  return kept.join('\n')
}

/** Turn an MDX body into feed-ready HTML with absolute URLs. */
export const mdxToFeedHtml = async (
  body: string,
  context: Readonly<FeedUrlContext>
): Promise<string> => {
  const html = await marked.parse(prepareMdxForFeed(body), {
    async: true,
    gfm: true,
  })
  return absolutizeHtmlUrls(html, context)
}

/** Turn a blog post into RSS-friendly HTML (no Astro Container). */
export const renderPostHtml = async (
  post: Readonly<Pick<CollectionEntry<'blog'>, 'body'>>,
  context: Readonly<FeedUrlContext>
): Promise<string> => {
  let markdown = ''
  if (typeof post.body === 'string') {
    markdown = post.body
  }
  return await mdxToFeedHtml(markdown, context)
}
