interface UrlAttrGroups {
  attr: string
  path: string
}

/** Make root-relative href/src absolute for RSS readers. */
export const absolutizeHtmlUrls = (
  html: string,
  siteOrigin: string
): string => {
  const origin = siteOrigin.replace(/\/$/u, '')
  const withAbsoluteUrls = html.replaceAll(
    /(?<attr>\s(?:href|src))="(?<path>\/[^"]*)"/gu,
    (match: string, ...args: Array<unknown>) => {
      const groups = args.at(-1)
      if (
        typeof groups === 'object' &&
        groups !== null &&
        'attr' in groups &&
        'path' in groups
      ) {
        const { attr, path } = groups as UrlAttrGroups
        return `${attr}="${origin}${path}"`
      }
      return match
    }
  )
  return withAbsoluteUrls
    .replace(/^<!DOCTYPE html>/iu, '')
    .replaceAll(/<\/?(?:html|head|body)[^>]*>/giu, '')
}
