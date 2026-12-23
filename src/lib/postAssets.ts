import type { ImageMetadata } from 'astro'

const BLOG_ROOT = '../../content/blog/'

const assetModules = import.meta.glob<unknown>(
  '../../content/blog/*/*.{avif,gif,jpeg,jpg,png,svg,webp}',
  { eager: true, import: 'default' }
)

const isObjectLike = (value: unknown): value is object =>
  (typeof value === 'object' || typeof value === 'function') && value !== null

const isImageMetadata = (value: unknown): value is ImageMetadata =>
  isObjectLike(value) &&
  'src' in value &&
  typeof value.src === 'string' &&
  'width' in value &&
  typeof value.width === 'number' &&
  'format' in value &&
  typeof value.format === 'string'

const urlFromModule = (value: unknown): string | null => {
  if (typeof value === 'string') {
    return value
  }
  if (isObjectLike(value) && 'src' in value && typeof value.src === 'string') {
    return value.src
  }
  return null
}

const postModules = (postId: string): Array<[string, unknown]> => {
  const prefix = `${BLOG_ROOT}${postId}/`
  return Object.entries(assetModules)
    .filter(([path]) => path.startsWith(prefix))
    .map(([path, value]) => [path.slice(prefix.length), value])
}

/** Built URLs of the images in a blog post's folder, keyed by file name. */
export const postAssetUrls = (postId: string): Record<string, string> => {
  const assets: Record<string, string> = {}
  for (const [fileName, value] of postModules(postId)) {
    const url = urlFromModule(value)
    if (url !== null) {
      assets[fileName] = url
    }
  }
  return assets
}

/** Image metadata (for astro:assets) of the images in a blog post's folder, keyed by file name. */
export const postImages = (postId: string): Record<string, ImageMetadata> => {
  const images: Record<string, ImageMetadata> = {}
  for (const [fileName, value] of postModules(postId)) {
    if (isImageMetadata(value)) {
      images[fileName] = value
    }
  }
  return images
}
