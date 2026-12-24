import type { SchemaContext } from 'astro:content'
import type { glob } from 'astro/loaders'
import { z } from 'astro/zod'
import { describe, expect, it, vi } from 'vite-plus/test'

import { collections } from './content.config'

vi.mock(import('astro:content'), () => ({
  defineCollection: <Config>(config: Config): Config => config,
}))
// Keeps the options on the loader so tests can see what each collection globs.
vi.mock(import('astro/loaders'), () => ({
  glob: (options: Parameters<typeof glob>[0]): ReturnType<typeof glob> => {
    const loader = {
      load: vi.fn<ReturnType<typeof glob>['load']>(),
      name: 'glob',
      options,
    }
    return loader
  },
}))

const imageContext: SchemaContext = {
  image: () =>
    z.object({
      format: z.union([
        z.literal('png'),
        z.literal('jpg'),
        z.literal('jpeg'),
        z.literal('tiff'),
        z.literal('webp'),
        z.literal('gif'),
        z.literal('svg'),
        z.literal('avif'),
        z.literal('apng'),
      ]),
      height: z.number(),
      src: z.string(),
      width: z.number(),
    }),
}

const resolveSchema = (
  schema: z.core.$ZodType | ((context: SchemaContext) => z.core.$ZodType)
): z.core.$ZodType => {
  if (typeof schema === 'function') {
    return schema(imageContext)
  }
  return schema
}

const parse = (
  config: Readonly<{
    schema?: z.core.$ZodType | ((context: SchemaContext) => z.core.$ZodType)
  }>,
  value: unknown
): ReturnType<typeof z.safeParse> => {
  expect(config.schema).toBeDefined()
  return z.safeParse(resolveSchema(config.schema ?? z.never()), value)
}

describe('content collections', () => {
  it('loads blog posts from folders, skipping drafts', () => {
    expect(collections.blog).toMatchObject({
      loader: {
        options: {
          base: './content/blog',
          pattern: ['*/index.mdx', '!drafts/**'],
        },
      },
    })
  })

  it('loads every markdown or mdx page', () => {
    expect(collections.pages).toMatchObject({
      loader: {
        options: { base: './content/pages', pattern: '**/*.{md,mdx}' },
      },
    })
  })
})

describe('blog schema', () => {
  it('parses the date as a local calendar day', () => {
    const result = parse(collections.blog, {
      date: '2022-03-02',
      image: { format: 'png', height: 1, src: '/a.png', width: 1 },
      tags: 'ux, design',
      title: 'Pretty vs usable',
    })
    expect(result.success).toBe(true)
    expect(result.data).toMatchObject({
      date: new Date(2022, 2, 2),
      title: 'Pretty vs usable',
    })
  })

  it('rejects impossible dates with a readable message', () => {
    const result = parse(collections.blog, {
      date: '2022-02-30',
      title: 'Nope',
    })
    expect(result.success).toBe(false)
    expect(result.error).toMatchObject({
      issues: [{ message: 'Invalid date "2022-02-30"', path: ['date'] }],
    })
  })

  it('requires a title', () => {
    expect(parse(collections.blog, { date: '2022-03-02' }).success).toBe(false)
  })
})

describe('pages schema', () => {
  it('accepts pages without a date', () => {
    expect(parse(collections.pages, { title: 'About' })).toMatchObject({
      data: { title: 'About' },
      success: true,
    })
  })

  it('still validates a date when one is given', () => {
    expect(
      parse(collections.pages, { date: 'someday', title: 'About' }).success
    ).toBe(false)
  })
})
