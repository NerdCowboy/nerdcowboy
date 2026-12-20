import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

/** Parse YYYY-MM-DD as a local calendar date (avoid UTC off-by-one). */
const localDate = z.string().transform((value) => {
  const match = /^(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})/u.exec(value)
  if (!match) {
    return new Date(value)
  }
  const groups = match.groups as Record<string, string>
  return new Date(
    Number(groups.year),
    Number(groups.month) - 1,
    Number(groups.day)
  )
})

const blog = defineCollection({
  loader: glob({
    base: './content/blog',
    // Explicitly exclude drafts/ (also gitignored); do not rely on depth alone.
    pattern: ['*/index.mdx', '!drafts/**'],
  }),
  schema: z.object({
    date: localDate,
    description: z.string().optional(),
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
