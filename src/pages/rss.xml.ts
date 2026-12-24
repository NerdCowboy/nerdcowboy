import type { APIContext } from 'astro'

import { buildRssFeed } from '../lib/buildRssFeed'

export const GET = async (
  context: Readonly<Pick<APIContext, 'site'>>
): Promise<Response> => await buildRssFeed(context)
