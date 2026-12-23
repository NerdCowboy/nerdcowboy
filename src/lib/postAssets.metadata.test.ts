import type { ImageMetadata } from 'astro'
import { describe, expect, it, vi } from 'vite-plus/test'

import { postAssetUrls, postImages } from './postAssets'

const images = vi.hoisted(
  (): Record<'icon' | 'svgComponent', ImageMetadata> => {
    const svg: ImageMetadata = {
      format: 'svg',
      height: 32,
      src: '/_astro/icons.abc.svg',
      width: 32,
    }
    return {
      icon: {
        format: 'png',
        height: 64,
        src: '/_astro/dam-icon.abc.png',
        width: 64,
      },
      // Astro imports SVGs as components that carry their image metadata.
      svgComponent: Object.assign(() => null, svg),
    }
  }
)

// Astro's image pipeline imports images as metadata objects instead of URL strings.
vi.mock(import('../../content/blog/pretty-vs-usable/dam-icon.png'), () => ({
  default: images.icon,
}))
vi.mock(
  import('../../content/blog/pretty-vs-usable/fb-messenger-icons.jpg'),
  () => ({ default: images.svgComponent })
)
// A string path because the value deliberately breaks the declared ImageMetadata type.
// oxlint-disable-next-line vitest/prefer-import-in-mock
vi.mock('../../content/blog/pretty-vs-usable/why-not-both.gif', () => ({
  default: null,
}))

describe('post assets from the astro image pipeline', () => {
  it('uses the src of image objects and skips modules without a URL', () => {
    expect(postAssetUrls('pretty-vs-usable')).toStrictEqual({
      'dam-icon.png': '/_astro/dam-icon.abc.png',
      'fb-messenger-icons.jpg': '/_astro/icons.abc.svg',
    })
  })

  it('returns image metadata from objects and svg components', () => {
    expect(postImages('pretty-vs-usable')).toStrictEqual({
      'dam-icon.png': images.icon,
      'fb-messenger-icons.jpg': images.svgComponent,
    })
  })
})
