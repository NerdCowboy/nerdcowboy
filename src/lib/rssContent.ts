import type { MatchGroups } from './replaceMatches'

import { replaceMatches } from './replaceMatches'

export interface FeedUrlContext {
  /** Built URLs of images stored next to the post, keyed by file name. */
  assets: Readonly<Record<string, string>>
  /** Absolute URL of the post; relative URLs resolve against it. */
  pageUrl: string
}

const HAS_SCHEME = /^[a-z][\d+.a-z-]*:/iu
const URL_ATTRIBUTE =
  /(?<name>\s(?:href|poster|src|srcset))=(?:"(?<double>[^"]*)"|'(?<single>[^']*)')/giu

export const resolveFeedUrl = (
  url: string,
  context: Readonly<FeedUrlContext>
): string => {
  const trimmed = url.trim()
  if (trimmed.length === 0 || HAS_SCHEME.test(trimmed)) {
    return trimmed
  }
  if (trimmed.startsWith('//')) {
    return `https:${trimmed}`
  }
  const fileName = trimmed.replace(/^\.\//u, '')
  if (Object.hasOwn(context.assets, fileName)) {
    return new URL(context.assets[fileName], context.pageUrl).href
  }
  return new URL(trimmed, context.pageUrl).href
}

const resolveSrcset = (
  srcset: string,
  context: Readonly<FeedUrlContext>
): string =>
  srcset
    .split(',')
    .map((candidate) => {
      const [url = '', ...descriptors] = candidate.trim().split(/\s+/u)
      return [resolveFeedUrl(url, context), ...descriptors].join(' ')
    })
    .join(', ')

const rewriteAttribute = (
  groups: MatchGroups,
  context: Readonly<FeedUrlContext>
): string => {
  const name = groups.name ?? ''
  let quote = '"'
  let value = groups.double ?? ''
  if (typeof groups.single === 'string') {
    quote = "'"
    value = groups.single
  }
  if (name.toLowerCase().endsWith('srcset')) {
    return `${name}=${quote}${resolveSrcset(value, context)}${quote}`
  }
  return `${name}=${quote}${resolveFeedUrl(value, context)}${quote}`
}

/** Make every href/src/srcset absolute so feed readers can load them. */
export const absolutizeHtmlUrls = (
  html: string,
  context: Readonly<FeedUrlContext>
): string =>
  replaceMatches(html, URL_ATTRIBUTE, (groups) =>
    rewriteAttribute(groups, context)
  )
