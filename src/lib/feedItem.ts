import { splitTags } from './posts'

export interface FeedPostData {
  date: Date
  description?: string
  subtitle?: string
  tags?: string
  title: string
}

export interface FeedItem {
  categories?: Array<string>
  content: string
  description: string
  link: string
  pubDate: Date
  title: string
}

const firstNonEmpty = (values: ReadonlyArray<unknown>): string => {
  for (const value of values) {
    if (typeof value === 'string' && value.length > 0) {
      return value
    }
  }
  return ''
}

/** One RSS item; the description falls back to the subtitle. */
export const toFeedItem = (
  data: Readonly<FeedPostData>,
  link: string,
  content: string
): FeedItem => {
  const item: FeedItem = {
    content,
    description: firstNonEmpty([data.description, data.subtitle]),
    link,
    pubDate: data.date,
    title: data.title,
  }
  const categories = splitTags(data.tags)
  if (categories.length > 0) {
    item.categories = categories
  }
  return item
}
