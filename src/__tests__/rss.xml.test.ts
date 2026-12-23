import { describe, expect, it, vi } from 'vite-plus/test'

import { buildRssFeed } from '../lib/buildRssFeed'
import { GET as getRssXml } from '../pages/rss.xml'

vi.mock(import('../lib/buildRssFeed'), () => ({
  buildRssFeed: vi.fn<typeof buildRssFeed>(
    async () => await Promise.resolve(new Response('feed'))
  ),
}))

describe('rss.xml route', () => {
  it('responds with the built feed for the request site', async () => {
    const context = { site: new URL('https://nerdcowboy.com') }
    const response = await getRssXml(context)
    await expect(response.text()).resolves.toBe('feed')
    expect(buildRssFeed).toHaveBeenCalledWith(context)
  })
})
