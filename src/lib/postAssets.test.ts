import { describe, expect, it } from 'vite-plus/test'

import { postAssetUrls, postImages } from './postAssets'

describe('post asset urls', () => {
  it('lists only the images in the post folder, keyed by file name', () => {
    const assets = postAssetUrls('pretty-vs-usable')
    expect(Object.keys(assets).toSorted()).toStrictEqual([
      'dam-icon.png',
      'fb-messenger-icons.jpg',
      'why-not-both.gif',
    ])
    expect(assets['why-not-both.gif']).toMatch(/why-not-both\.gif$/u)
  })

  it('returns nothing for unknown posts or partial ids', () => {
    expect(postAssetUrls('missing')).toStrictEqual({})
    expect(postAssetUrls('pretty-vs')).toStrictEqual({})
  })

  it('only returns image metadata objects', () => {
    // Plain Vite (no Astro image pipeline) imports images as URL strings.
    expect(postImages('pretty-vs-usable')).toStrictEqual({})
  })
})
