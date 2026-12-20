import type { APIContext } from 'astro'

import { buildRssFeed } from '../lib/buildRssFeed'

export const GET = async (context: Readonly<APIContext>): Promise<Response> =>
  await buildRssFeed(context)
