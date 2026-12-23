import { socialLinks } from '../components/lariat/content'
import { SITE_AUTHOR, SITE_DESCRIPTION, SITE_TITLE } from '../consts'

export interface ArticleMeta {
  title: string
  description: string
  url: string
  datePublished: string
  image: string
}

interface Ref {
  '@id': string
}

interface PersonNode {
  '@id': string
  '@type': 'Person'
  address: {
    '@type': 'PostalAddress'
    addressCountry: string
    addressLocality: string
    addressRegion: string
  }
  jobTitle: string
  name: string
  sameAs: Array<string>
  url: string
  worksFor: { '@type': 'Organization'; name: string }
}

interface WebSiteNode {
  '@id': string
  '@type': 'WebSite'
  description: string
  name: string
  publisher: Ref
  url: string
}

interface BlogPostingNode {
  '@type': 'BlogPosting'
  author: Ref
  datePublished: string
  description: string
  headline: string
  image: string
  mainEntityOfPage: string
  publisher: Ref
  url: string
}

export type StructuredNode = BlogPostingNode | PersonNode | WebSiteNode

const personRef = (siteUrl: string): Ref => ({ '@id': `${siteUrl}#person` })

const person = (siteUrl: string): PersonNode => ({
  ...personRef(siteUrl),
  '@type': 'Person',
  address: {
    '@type': 'PostalAddress',
    addressCountry: 'US',
    addressLocality: 'Phoenix',
    addressRegion: 'AZ',
  },
  jobTitle: 'Tech Lead',
  name: SITE_AUTHOR,
  sameAs: socialLinks.map(({ href }) => href),
  url: siteUrl,
  worksFor: { '@type': 'Organization', name: 'Hearst Magazines' },
})

const website = (siteUrl: string): WebSiteNode => ({
  '@id': `${siteUrl}#website`,
  '@type': 'WebSite',
  description: SITE_DESCRIPTION,
  name: SITE_TITLE,
  publisher: personRef(siteUrl),
  url: siteUrl,
})

const blogPosting = (
  siteUrl: string,
  article: Readonly<ArticleMeta>
): BlogPostingNode => ({
  '@type': 'BlogPosting',
  author: personRef(siteUrl),
  datePublished: article.datePublished,
  description: article.description,
  headline: article.title,
  image: article.image,
  mainEntityOfPage: article.url,
  publisher: personRef(siteUrl),
  url: article.url,
})

/** schema.org JSON-LD for the page head. `<` is escaped so content can't close the script tag. */
export const buildStructuredData = (
  siteUrl: string,
  article: Readonly<ArticleMeta> | null
): string => {
  const graph: Array<StructuredNode> = [person(siteUrl), website(siteUrl)]
  if (article) {
    graph.push(blogPosting(siteUrl, article))
  }
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': graph,
  }).replaceAll('<', String.raw`\u003c`)
}
