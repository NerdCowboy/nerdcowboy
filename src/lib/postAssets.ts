import type { ImageMetadata } from 'astro'

const BLOG_ROOT = '../../content/blog/'

// Astro's image pipeline imports these as metadata; plain Vite imports them as URLs.
const assetModules = import.meta.glob<string | ImageMetadata>(
  '../../content/blog/*/*.{avif,gif,jpeg,jpg,png,svg,webp}',
  { eager: true, import: 'default' }
)

const postModules = (
  postId: string
): Array<[string, string | ImageMetadata]> => {
  const prefix = `${BLOG_ROOT}${postId}/`
  return Object.entries(assetModules)
    .filter(([path]) => path.startsWith(prefix))
    .map(([path, value]) => [path.slice(prefix.length), value])
}

const urlOf = (value: string | ImageMetadata): string => {
  if (typeof value === 'string') {
    return value
  }
  return value.src
}

/** Built URLs of the images in a blog post's folder, keyed by file name. */
export const postAssetUrls = (postId: string): Record<string, string> => {
  const assets: Record<string, string> = {}
  for (const [fileName, value] of postModules(postId)) {
    assets[fileName] = urlOf(value)
  }
  return assets
}

/** Image metadata (for astro:assets) of the images in a blog post's folder, keyed by file name. */
export const postImages = (postId: string): Record<string, ImageMetadata> => {
  const images: Record<string, ImageMetadata> = {}
  for (const [fileName, value] of postModules(postId)) {
    if (typeof value !== 'string') {
      images[fileName] = value
    }
  }
  return images
}
