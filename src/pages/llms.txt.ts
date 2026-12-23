import type { APIContext } from 'astro'

import { buildLlmsTxt } from '../lib/buildLlmsTxt'

export const GET = async (
  context: Readonly<Pick<APIContext, 'site'>>
): Promise<Response> => await buildLlmsTxt(context)
