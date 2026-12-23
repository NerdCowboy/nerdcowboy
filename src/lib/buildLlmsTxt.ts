import type { APIContext } from 'astro'

import { navLinks, socialLinks } from '../components/lariat/content'
import { SITE_AUTHOR, SITE_DESCRIPTION, SITE_TITLE } from '../consts'
import { blogSlug, getBlogPostsSorted } from './articles'

const listItem = (label: string, url: string, note = ''): string => {
  if (note) {
    return `- [${label}](${url}): ${note}`
  }
  return `- [${label}](${url})`
}

/** Plain-text site index for AI tools, per https://llmstxt.org. */
export const buildLlmsTxt = async (
  context: Readonly<Partial<Pick<APIContext, 'site'>>>
): Promise<Response> => {
  const { site } = context
  if (!site) {
    throw new TypeError('Site URL is not configured in astro.config')
  }
  const link = (path: string): string => new URL(path, site).href
  const posts = await getBlogPostsSorted()

  const lines = [
    `# ${SITE_TITLE}`,
    '',
    `> ${SITE_DESCRIPTION}`,
    '',
    `Personal site of ${SITE_AUTHOR}: portfolio, blog posts on UX and frontend engineering, and contact.`,
    '',
    '## Pages',
    '',
    ...navLinks.map(({ href, label }) => listItem(label, link(href))),
    '',
    '## Blog',
    '',
    ...posts.map((post) =>
      listItem(
        post.data.title,
        link(blogSlug(post)),
        post.data.description ?? post.data.subtitle ?? ''
      )
    ),
    '',
    '## Optional',
    '',
    listItem('RSS feed', link('/rss.xml')),
    ...socialLinks.map(({ href, label }) => listItem(label, href)),
    '',
  ]

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
