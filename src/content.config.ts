import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

import { parseLocalDate } from './lib/localDate'

const localDate = z.string().transform((value, context) => {
  try {
    return parseLocalDate(value)
  } catch {
    context.addIssue({ code: 'custom', message: `Invalid date "${value}"` })
    return z.NEVER
  }
})

const blog = defineCollection({
  loader: glob({
    base: './content/blog',
    // Single source of truth for hiding drafts/ (also gitignored); do not rely on depth alone.
    pattern: ['*/index.mdx', '!drafts/**'],
  }),
  schema: ({ image }) =>
    z.object({
      date: localDate,
      description: z.string().optional(),
      image: image().optional(),
      imageAlt: z.string().optional(),
      subtitle: z.string().optional(),
      tags: z.string().optional(),
      title: z.string(),
    }),
})

const pages = defineCollection({
  loader: glob({
    base: './content/pages',
    pattern: '**/*.{md,mdx}',
  }),
  schema: z.object({
    date: localDate.optional(),
    description: z.string().optional(),
    subtitle: z.string().optional(),
    tags: z.string().optional(),
    title: z.string(),
  }),
})

export const collections = { blog, pages }
