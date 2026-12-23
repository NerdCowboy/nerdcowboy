import { describe, expect, it, vi } from 'vite-plus/test'

import { buildLlmsTxt } from '../lib/buildLlmsTxt'
import { GET as getLlmsTxt } from '../pages/llms.txt'

vi.mock(import('../lib/buildLlmsTxt'), () => ({
  buildLlmsTxt: vi.fn<typeof buildLlmsTxt>(
    async () => await Promise.resolve(new Response('index'))
  ),
}))

describe('llms.txt route', () => {
  it('responds with the built index for the request site', async () => {
    const context = { site: new URL('https://nerdcowboy.com') }
    const response = await getLlmsTxt(context)
    await expect(response.text()).resolves.toBe('index')
    expect(buildLlmsTxt).toHaveBeenCalledWith(context)
  })
})
